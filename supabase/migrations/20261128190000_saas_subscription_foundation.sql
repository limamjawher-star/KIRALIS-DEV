BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='30s';
SET LOCAL timezone='UTC';
-- Independent platform authorization. No self-enrollment or client writes.
CREATE TABLE public.platform_administrators (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 granted_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.platform_administrators ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.platform_administrators FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.platform_administrators TO authenticated;
CREATE POLICY platform_admin_self_read ON public.platform_administrators FOR SELECT TO authenticated USING(user_id=(SELECT auth.uid()));

CREATE TABLE public.agency_subscriptions (
 agency_id uuid PRIMARY KEY REFERENCES public.agencies(id) ON DELETE RESTRICT,
 trial_started_at timestamptz NOT NULL DEFAULT now(),
 trial_ends_at timestamptz NOT NULL DEFAULT (now()+interval '1 month'),
 paid_plan text CHECK(paid_plan IN ('monthly','annual')),
 paid_started_at timestamptz,
 paid_ends_at timestamptz,
 version integer NOT NULL DEFAULT 1 CHECK(version>0),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(trial_ends_at>trial_started_at),
 CHECK((paid_plan IS NULL AND paid_started_at IS NULL AND paid_ends_at IS NULL) OR
       (paid_plan IS NOT NULL AND paid_started_at IS NOT NULL AND paid_ends_at IS NOT NULL
        AND paid_started_at>=trial_ends_at AND paid_ends_at>paid_started_at))
);
ALTER TABLE public.agency_subscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.agency_subscriptions FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.agency_subscriptions TO authenticated;
CREATE POLICY subscription_owner_read ON public.agency_subscriptions FOR SELECT TO authenticated
 USING(public.has_agency_role(agency_id,ARRAY['owner']::public.agency_role[]));

CREATE TABLE public.subscription_term_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 agency_id uuid NOT NULL REFERENCES public.agency_subscriptions(agency_id) ON DELETE RESTRICT,
 recorded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 plan text NOT NULL CHECK(plan IN ('monthly','annual')),
 amount_minor integer NOT NULL CHECK((plan='monthly' AND amount_minor=49000) OR (plan='annual' AND amount_minor=490000)),
 external_reference text NOT NULL CHECK(length(external_reference) BETWEEN 3 AND 80),
 term_starts_at timestamptz NOT NULL,
 term_ends_at timestamptz NOT NULL CHECK(term_ends_at>term_starts_at),
 recorded_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(agency_id,external_reference)
);
ALTER TABLE public.subscription_term_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.subscription_term_events FROM PUBLIC,anon,authenticated;
CREATE INDEX subscription_event_actor_fk ON public.subscription_term_events(recorded_by);
CREATE INDEX subscription_event_recent ON public.subscription_term_events(recorded_at DESC,id);
-- Existing agencies receive a fresh full month at rollout, not a retroactive expiry.
INSERT INTO public.agency_subscriptions(agency_id) SELECT id FROM public.agencies;
CREATE FUNCTION kiralis_private.start_agency_trial() RETURNS trigger
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET timezone='UTC' AS $trial$
BEGIN
 INSERT INTO public.agency_subscriptions(agency_id) VALUES(NEW.id);
 RETURN NEW;
END $trial$;
REVOKE ALL ON FUNCTION kiralis_private.start_agency_trial() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER kiralis_start_agency_trial AFTER INSERT ON public.agencies
 FOR EACH ROW EXECUTE FUNCTION kiralis_private.start_agency_trial();

CREATE FUNCTION kiralis_private.is_platform_administrator() RETURNS boolean
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $admin$
 SELECT auth.uid() IS NOT NULL AND EXISTS(
 SELECT 1 FROM public.platform_administrators p JOIN auth.users u ON u.id=p.user_id
 WHERE p.user_id=auth.uid() AND u.email_confirmed_at IS NOT NULL)
$admin$;
REVOKE ALL ON FUNCTION kiralis_private.is_platform_administrator() FROM PUBLIC,anon,authenticated;

-- Minimal admin-only directory; never return rental/customer/staff records.
CREATE FUNCTION public.platform_subscription_directory(p_offset integer DEFAULT 0) RETURNS jsonb
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $directory$
DECLARE output jsonb;
BEGIN
 IF NOT kiralis_private.is_platform_administrator() THEN RAISE EXCEPTION 'Platform administrator required' USING ERRCODE='42501'; END IF;
 IF p_offset IS NULL OR p_offset<0 OR p_offset>1000000 THEN RAISE EXCEPTION 'Invalid page' USING ERRCODE='22023'; END IF;
 SELECT jsonb_build_object(
 'total',(SELECT count(*) FROM public.agency_subscriptions),
 'trial',(SELECT count(*) FROM public.agency_subscriptions WHERE trial_ends_at>now()),
 'active',(SELECT count(*) FROM public.agency_subscriptions WHERE trial_ends_at<=now() AND paid_ends_at>now()),
 'expired',(SELECT count(*) FROM public.agency_subscriptions WHERE trial_ends_at<=now() AND (paid_ends_at IS NULL OR paid_ends_at<=now())),
 'rows',COALESCE((SELECT jsonb_agg(to_jsonb(s) ORDER BY s.trial_started_at DESC,s.agency_id) FROM
   (SELECT sub.*,a.name AS agency_name FROM public.agency_subscriptions sub JOIN public.agencies a ON a.id=sub.agency_id
    ORDER BY sub.trial_started_at DESC,sub.agency_id LIMIT 50 OFFSET p_offset) s),'[]'::jsonb),
 'recent',COALESCE((SELECT jsonb_agg(to_jsonb(e) ORDER BY e.recorded_at DESC,e.id) FROM
   (SELECT ev.id,ev.agency_id,a.name AS agency_name,ev.plan,ev.amount_minor,ev.term_starts_at,ev.term_ends_at,ev.recorded_at
    FROM public.subscription_term_events ev JOIN public.agencies a ON a.id=ev.agency_id ORDER BY ev.recorded_at DESC,ev.id LIMIT 20) e),'[]'::jsonb)
 ) INTO output;
 RETURN output;
END $directory$;
REVOKE ALL ON FUNCTION public.platform_subscription_directory(integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.platform_subscription_directory(integer) TO authenticated;

-- Manual confirmation only. Lock row and compare version before extending.
CREATE FUNCTION public.record_subscription_term(p_agency_id uuid,p_version integer,p_plan text,p_reference text)
 RETURNS public.agency_subscriptions LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET timezone='UTC' AS $term$
DECLARE s public.agency_subscriptions; start_at timestamptz; end_at timestamptz; ref text:=btrim(p_reference);
BEGIN
 IF NOT kiralis_private.is_platform_administrator() THEN RAISE EXCEPTION 'Platform administrator required' USING ERRCODE='42501'; END IF;
 IF p_plan IS NULL OR p_plan NOT IN ('monthly','annual') OR p_version IS NULL OR p_version<1
 OR ref IS NULL OR ref !~ '^[A-Za-z0-9][A-Za-z0-9 ._/-]{2,79}$' THEN RAISE EXCEPTION 'Invalid term or reference' USING ERRCODE='22023'; END IF;
 SELECT * INTO s FROM public.agency_subscriptions WHERE agency_id=p_agency_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Subscription unavailable' USING ERRCODE='P0002'; END IF;
 IF s.version<>p_version THEN RAISE EXCEPTION 'Reload subscription' USING ERRCODE='40001'; END IF;
 IF s.paid_ends_at>now() AND s.paid_plan<>p_plan THEN RAISE EXCEPTION 'Change billing term after current paid period ends' USING ERRCODE='23514'; END IF;
 start_at:=greatest(now(),s.trial_ends_at,COALESCE(s.paid_ends_at,s.trial_ends_at));
 end_at:=start_at+CASE WHEN p_plan='monthly' THEN interval '1 month' ELSE interval '1 year' END;
 INSERT INTO public.subscription_term_events(agency_id,recorded_by,plan,amount_minor,external_reference,term_starts_at,term_ends_at)
 VALUES(s.agency_id,auth.uid(),p_plan,CASE WHEN p_plan='monthly' THEN 49000 ELSE 490000 END,ref,start_at,end_at);
 UPDATE public.agency_subscriptions SET paid_plan=p_plan,
 paid_started_at=CASE WHEN s.paid_ends_at>now() THEN s.paid_started_at ELSE start_at END,
 paid_ends_at=end_at,version=version+1,updated_at=now()
 WHERE agency_id=s.agency_id RETURNING * INTO s;
 RETURN s;
END $term$;
REVOKE ALL ON FUNCTION public.record_subscription_term(uuid,integer,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.record_subscription_term(uuid,integer,text,text) TO authenticated;
COMMIT;
