BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='30s';
SET LOCAL timezone='UTC';

-- Existing pilot agencies are approved. Future agencies require review.
ALTER TABLE public.agency_subscriptions ADD COLUMN approval_status text NOT NULL DEFAULT 'approved'
 CHECK(approval_status IN ('pending','approved','suspended'));
ALTER TABLE public.agency_subscriptions ALTER COLUMN approval_status SET DEFAULT 'pending';

CREATE TABLE kiralis_private.commercial_configuration(
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 enforce_writes boolean NOT NULL DEFAULT false
);
ALTER TABLE kiralis_private.commercial_configuration ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON kiralis_private.commercial_configuration FROM PUBLIC,anon,authenticated;
INSERT INTO kiralis_private.commercial_configuration(singleton,enforce_writes) VALUES(true,false);

CREATE TABLE kiralis_private.agency_access_events(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 agency_id uuid NOT NULL REFERENCES public.agency_subscriptions(agency_id) ON DELETE RESTRICT,
 actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 previous_status text NOT NULL CHECK(previous_status IN ('pending','approved','suspended')),
 new_status text NOT NULL CHECK(new_status IN ('pending','approved','suspended')),
 recorded_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE kiralis_private.agency_access_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON kiralis_private.agency_access_events FROM PUBLIC,anon,authenticated;
CREATE INDEX agency_access_events_agency_fk ON kiralis_private.agency_access_events(agency_id);
CREATE INDEX agency_access_events_actor_fk ON kiralis_private.agency_access_events(actor_id);

-- Pending registration becomes a full free calendar month upon approval.
-- Resumption after suspension does not reset trial or paid dates.
CREATE FUNCTION public.set_commercial_agency_status(p_agency_id uuid,p_version integer,p_status text)
RETURNS public.agency_subscriptions LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET timezone='UTC' AS $status$
DECLARE s public.agency_subscriptions; previous text;
BEGIN
 IF NOT kiralis_private.is_platform_administrator() THEN RAISE EXCEPTION 'Platform administrator required' USING ERRCODE='42501'; END IF;
 IF p_version IS NULL OR p_version<1 OR p_status IS NULL OR p_status NOT IN ('approved','suspended') THEN RAISE EXCEPTION 'Invalid status' USING ERRCODE='22023'; END IF;
 SELECT * INTO s FROM public.agency_subscriptions WHERE agency_id=p_agency_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Subscription unavailable' USING ERRCODE='P0002'; END IF;
 IF s.version<>p_version THEN RAISE EXCEPTION 'Reload subscription' USING ERRCODE='40001'; END IF;
 previous:=s.approval_status;
 IF NOT ((previous='pending' AND p_status='approved') OR (previous='approved' AND p_status='suspended') OR (previous='suspended' AND p_status='approved')) THEN
  RAISE EXCEPTION 'Invalid agency status transition' USING ERRCODE='23514';
 END IF;
 UPDATE public.agency_subscriptions SET approval_status=p_status,
 trial_started_at=CASE WHEN previous='pending' AND paid_plan IS NULL THEN now() ELSE trial_started_at END,
 trial_ends_at=CASE WHEN previous='pending' AND paid_plan IS NULL THEN now()+interval '1 month' ELSE trial_ends_at END,
 version=version+1,updated_at=now() WHERE agency_id=p_agency_id RETURNING * INTO s;
 INSERT INTO kiralis_private.agency_access_events(agency_id,actor_id,previous_status,new_status) VALUES(p_agency_id,auth.uid(),previous,p_status);
 RETURN s;
END $status$;
REVOKE ALL ON FUNCTION public.set_commercial_agency_status(uuid,integer,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.set_commercial_agency_status(uuid,integer,text) TO authenticated;

-- Prevent payment confirmation for an unapproved or suspended agency even in monitoring mode.
CREATE FUNCTION kiralis_private.guard_paid_term_approval() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $term$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.agency_subscriptions WHERE agency_id=NEW.agency_id AND approval_status='approved') THEN
  RAISE EXCEPTION 'Approve agency before recording payment' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $term$;
REVOKE ALL ON FUNCTION kiralis_private.guard_paid_term_approval() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER subscription_term_requires_approval BEFORE INSERT ON public.subscription_term_events
 FOR EACH ROW EXECUTE FUNCTION kiralis_private.guard_paid_term_approval();

-- This guard covers ordinary Data API writes and existing SECURITY DEFINER RPC writes.
-- No membership SELECT policy is changed; existing authorized reads remain available.
CREATE FUNCTION kiralis_private.require_commercial_write(p_agency_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $guard$
DECLARE s public.agency_subscriptions; enabled boolean;
BEGIN
 IF auth.uid() IS NULL THEN RETURN; END IF; -- trusted database maintenance; anon has no business write grants
 SELECT enforce_writes INTO enabled FROM kiralis_private.commercial_configuration WHERE singleton;
 IF enabled IS FALSE THEN RETURN; END IF;
 SELECT * INTO s FROM public.agency_subscriptions WHERE agency_id=p_agency_id FOR SHARE;
 IF NOT FOUND OR s.approval_status<>'approved' OR NOT
 (s.trial_ends_at>now() OR COALESCE(s.paid_started_at<=now() AND s.paid_ends_at>now(),false)) THEN
  RAISE EXCEPTION 'Workspace read-only: approval or subscription required' USING ERRCODE='42501';
 END IF;
END $guard$;
REVOKE ALL ON FUNCTION kiralis_private.require_commercial_write(uuid) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION kiralis_private.guard_agency_business_write() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $write$
DECLARE old_agency uuid; new_agency uuid;
BEGIN
 -- Agency registration must remain atomic: permit the initial creator's owner membership only.
 IF TG_TABLE_NAME='agency_memberships' AND TG_OP='INSERT' THEN
  IF NEW.role='owner' AND NEW.user_id=auth.uid() AND EXISTS(
    SELECT 1 FROM public.agencies WHERE id=NEW.agency_id AND created_by=auth.uid()
  ) AND NOT EXISTS(SELECT 1 FROM public.agency_memberships WHERE agency_id=NEW.agency_id) THEN RETURN NEW; END IF;
 END IF;
 IF TG_OP<>'INSERT' THEN
  IF TG_TABLE_NAME='agencies' THEN old_agency:=OLD.id; ELSE old_agency:=OLD.agency_id; END IF;
  PERFORM kiralis_private.require_commercial_write(old_agency);
 END IF;
 IF TG_OP<>'DELETE' THEN
  IF TG_TABLE_NAME='agencies' THEN new_agency:=NEW.id; ELSE new_agency:=NEW.agency_id; END IF;
  IF old_agency IS DISTINCT FROM new_agency THEN PERFORM kiralis_private.require_commercial_write(new_agency); END IF;
  RETURN NEW;
 END IF;
 RETURN OLD;
END $write$;
REVOKE ALL ON FUNCTION kiralis_private.guard_agency_business_write() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER commercial_write_guard BEFORE UPDATE OR DELETE ON public.agencies FOR EACH ROW EXECUTE FUNCTION kiralis_private.guard_agency_business_write();
CREATE TRIGGER commercial_write_guard BEFORE INSERT OR UPDATE OR DELETE ON public.agency_memberships FOR EACH ROW EXECUTE FUNCTION kiralis_private.guard_agency_business_write();
CREATE TRIGGER commercial_write_guard BEFORE INSERT OR UPDATE OR DELETE ON public.agency_invitations FOR EACH ROW EXECUTE FUNCTION kiralis_private.guard_agency_business_write();
CREATE TRIGGER commercial_write_guard BEFORE INSERT OR UPDATE OR DELETE ON public.vehicles FOR EACH ROW EXECUTE FUNCTION kiralis_private.guard_agency_business_write();
CREATE TRIGGER commercial_write_guard BEFORE INSERT OR UPDATE OR DELETE ON public.vehicle_seasonal_rates FOR EACH ROW EXECUTE FUNCTION kiralis_private.guard_agency_business_write();
CREATE TRIGGER commercial_write_guard BEFORE INSERT OR UPDATE OR DELETE ON public.customers FOR EACH ROW EXECUTE FUNCTION kiralis_private.guard_agency_business_write();
CREATE TRIGGER commercial_write_guard BEFORE INSERT OR UPDATE OR DELETE ON public.customer_drivers FOR EACH ROW EXECUTE FUNCTION kiralis_private.guard_agency_business_write();
CREATE TRIGGER commercial_write_guard BEFORE INSERT OR UPDATE OR DELETE ON public.reservations FOR EACH ROW EXECUTE FUNCTION kiralis_private.guard_agency_business_write();
CREATE TRIGGER commercial_write_guard BEFORE INSERT OR UPDATE OR DELETE ON public.rental_contracts FOR EACH ROW EXECUTE FUNCTION kiralis_private.guard_agency_business_write();
CREATE TRIGGER commercial_write_guard BEFORE INSERT OR UPDATE OR DELETE ON public.vehicle_handover_inspections FOR EACH ROW EXECUTE FUNCTION kiralis_private.guard_agency_business_write();
CREATE TRIGGER commercial_write_guard BEFORE INSERT OR UPDATE OR DELETE ON public.finance_entries FOR EACH ROW EXECUTE FUNCTION kiralis_private.guard_agency_business_write();
CREATE TRIGGER commercial_write_guard BEFORE INSERT OR UPDATE OR DELETE ON public.maintenance_events FOR EACH ROW EXECUTE FUNCTION kiralis_private.guard_agency_business_write();

-- Active membership required; this minimal status does not expose prices or other tenant records.
CREATE FUNCTION public.agency_commercial_access(p_agency_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $access$
DECLARE s public.agency_subscriptions; enabled boolean; reason text;
BEGIN
 IF NOT public.is_active_agency_member(p_agency_id) THEN RAISE EXCEPTION 'Active membership required' USING ERRCODE='42501'; END IF;
 SELECT enforce_writes INTO enabled FROM kiralis_private.commercial_configuration WHERE singleton;
 SELECT * INTO s FROM public.agency_subscriptions WHERE agency_id=p_agency_id;
 reason:=CASE WHEN NOT FOUND THEN 'unavailable' WHEN s.approval_status<>'approved' THEN s.approval_status WHEN s.trial_ends_at>now() THEN 'trial' WHEN s.paid_started_at<=now() AND s.paid_ends_at>now() THEN 'active' ELSE 'expired' END;
 RETURN jsonb_build_object('status',reason,'enforcement',COALESCE(enabled,true),'read_only',COALESCE(enabled,true) AND reason NOT IN ('trial','active'));
END $access$;
REVOKE ALL ON FUNCTION public.agency_commercial_access(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.agency_commercial_access(uuid) TO authenticated;

-- Use the original authorized directory and add whole-database aggregates, not the visible page.
CREATE FUNCTION public.platform_commercial_overview(p_offset integer DEFAULT 0) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET timezone='UTC' AS $overview$
DECLARE d jsonb; m jsonb; month_start timestamptz:=date_trunc('month',now()); enabled boolean;
BEGIN
 IF NOT kiralis_private.is_platform_administrator() THEN RAISE EXCEPTION 'Platform administrator required' USING ERRCODE='42501'; END IF;
 d:=public.platform_subscription_directory(p_offset);
 SELECT enforce_writes INTO enabled FROM kiralis_private.commercial_configuration WHERE singleton;
 SELECT jsonb_build_object(
 'pending',(SELECT count(*) FROM public.agency_subscriptions WHERE approval_status='pending'),
 'suspended',(SELECT count(*) FROM public.agency_subscriptions WHERE approval_status='suspended'),
 'renewal_due',(SELECT count(*) FROM public.agency_subscriptions WHERE approval_status='approved' AND greatest(trial_ends_at,COALESCE(paid_ends_at,trial_ends_at))>now() AND greatest(trial_ends_at,COALESCE(paid_ends_at,trial_ends_at))<=now()+interval '7 days'),
 'monthly_active',(SELECT count(*) FROM public.agency_subscriptions WHERE approval_status='approved' AND paid_plan='monthly' AND paid_started_at<=now() AND paid_ends_at>now()),
 'annual_active',(SELECT count(*) FROM public.agency_subscriptions WHERE approval_status='approved' AND paid_plan='annual' AND paid_started_at<=now() AND paid_ends_at>now()),
 'mrr_minor',(SELECT round(COALESCE(sum(CASE WHEN paid_plan='monthly' THEN 49000::numeric ELSE 490000::numeric/12 END),0),0) FROM public.agency_subscriptions WHERE approval_status='approved' AND paid_started_at<=now() AND paid_ends_at>now()),
 'arr_minor',(SELECT COALESCE(sum(CASE WHEN paid_plan='monthly' THEN 588000::numeric ELSE 490000::numeric END),0) FROM public.agency_subscriptions WHERE approval_status='approved' AND paid_started_at<=now() AND paid_ends_at>now()),
 'confirmed_this_month_minor',(SELECT COALESCE(sum(amount_minor),0) FROM public.subscription_term_events WHERE recorded_at>=month_start AND recorded_at<month_start+interval '1 month'),
 'confirmed_all_time_minor',(SELECT COALESCE(sum(amount_minor),0) FROM public.subscription_term_events),
 'enforcement',COALESCE(enabled,true),
 'months',(SELECT COALESCE(jsonb_agg(jsonb_build_object('month',to_char(mo,'YYYY-MM'),'amount_minor',(SELECT COALESCE(sum(e.amount_minor),0) FROM public.subscription_term_events e WHERE e.recorded_at>=mo AND e.recorded_at<mo+interval '1 month')) ORDER BY mo),'[]'::jsonb) FROM generate_series(month_start-interval '5 months',month_start,interval '1 month') mo)
 ) INTO m;
 RETURN d||jsonb_build_object('commercial',m);
END $overview$;
REVOKE ALL ON FUNCTION public.platform_commercial_overview(integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.platform_commercial_overview(integer) TO authenticated;
COMMIT;
