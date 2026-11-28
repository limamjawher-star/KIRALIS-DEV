BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='30s';
SET LOCAL timezone='UTC';

-- All previous privileged commercial RPCs already call this helper.
-- AAL is a signed Supabase Auth claim, never client-controlled metadata.
CREATE OR REPLACE FUNCTION kiralis_private.is_platform_administrator()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $admin$
 SELECT auth.uid() IS NOT NULL AND COALESCE(auth.jwt()->>'aal','')='aal2' AND EXISTS(
 SELECT 1 FROM public.platform_administrators p JOIN auth.users u ON u.id=p.user_id
 WHERE p.user_id=auth.uid() AND u.email_confirmed_at IS NOT NULL)
$admin$;
REVOKE ALL ON FUNCTION kiralis_private.is_platform_administrator() FROM PUBLIC,anon,authenticated;

-- Owner-visible confirmation history, not a legal tax invoice. No actor IDs or
-- external receipt references are exposed to ordinary agency accounts.
GRANT SELECT (id,agency_id,plan,amount_minor,term_starts_at,term_ends_at,recorded_at)
 ON public.subscription_term_events TO authenticated;
CREATE POLICY subscription_receipt_owner_read ON public.subscription_term_events
 FOR SELECT TO authenticated USING(public.has_agency_role(agency_id,ARRAY['owner']::public.agency_role[]));
CREATE INDEX subscription_receipts_agency_date ON public.subscription_term_events(agency_id,recorded_at DESC,id);

-- In-app reminder is scoped to the active owner, with no false renewal alert for prepaid trials.
CREATE OR REPLACE FUNCTION public.agency_commercial_access(p_agency_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $access$
DECLARE s public.agency_subscriptions; enabled boolean; reason text; due_at timestamptz; reminder jsonb:=NULL;
BEGIN
 IF NOT public.is_active_agency_member(p_agency_id) THEN RAISE EXCEPTION 'Active membership required' USING ERRCODE='42501'; END IF;
 SELECT enforce_writes INTO enabled FROM kiralis_private.commercial_configuration WHERE singleton;
 SELECT * INTO s FROM public.agency_subscriptions WHERE agency_id=p_agency_id;
 reason:=CASE WHEN NOT FOUND THEN 'unavailable' WHEN s.approval_status<>'approved' THEN s.approval_status WHEN s.trial_ends_at>now() THEN 'trial' WHEN s.paid_started_at<=now() AND s.paid_ends_at>now() THEN 'active' ELSE 'expired' END;
 IF s.approval_status='approved' AND public.has_agency_role(p_agency_id,ARRAY['owner']::public.agency_role[]) THEN
  due_at:=greatest(s.trial_ends_at,COALESCE(s.paid_ends_at,s.trial_ends_at));
  IF due_at<=now()+interval '7 days' THEN
   reminder:=jsonb_build_object('due_at',due_at,'kind',CASE WHEN due_at<=now() THEN 'overdue' ELSE 'upcoming' END,'term',CASE WHEN s.paid_plan IS NULL THEN 'trial' ELSE 'paid' END);
  END IF;
 END IF;
 RETURN jsonb_build_object('status',reason,'enforcement',COALESCE(enabled,true),'read_only',COALESCE(enabled,true) AND reason NOT IN ('trial','active'),'reminder',reminder);
END $access$;
REVOKE ALL ON FUNCTION public.agency_commercial_access(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.agency_commercial_access(uuid) TO authenticated;

-- Calculated queue (no scheduler, no email sent, no duplicate notification rows).
CREATE FUNCTION public.platform_renewal_queue(p_offset integer DEFAULT 0) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $queue$
DECLARE output jsonb;
BEGIN
 IF NOT kiralis_private.is_platform_administrator() THEN RAISE EXCEPTION 'Platform administrator with MFA required' USING ERRCODE='42501'; END IF;
 IF p_offset IS NULL OR p_offset<0 OR p_offset>1000000 THEN RAISE EXCEPTION 'Invalid page' USING ERRCODE='22023'; END IF;
 WITH due AS (
 SELECT s.agency_id,a.name AS agency_name,greatest(s.trial_ends_at,COALESCE(s.paid_ends_at,s.trial_ends_at)) AS due_at,
 CASE WHEN s.paid_plan IS NULL THEN 'trial' ELSE 'paid' END AS term
 FROM public.agency_subscriptions s JOIN public.agencies a ON a.id=s.agency_id WHERE s.approval_status='approved'
 ), eligible AS (SELECT *,CASE WHEN due_at<=now() THEN 'overdue' ELSE 'upcoming' END AS kind FROM due WHERE due_at<=now()+interval '7 days')
 SELECT jsonb_build_object('total',(SELECT count(*) FROM eligible),'overdue',(SELECT count(*) FROM eligible WHERE kind='overdue'),
 'rows',COALESCE((SELECT jsonb_agg(to_jsonb(q) ORDER BY q.due_at,q.agency_id) FROM (SELECT * FROM eligible ORDER BY due_at,agency_id LIMIT 50 OFFSET p_offset) q),'[]'::jsonb))
 INTO output;
 RETURN output;
END $queue$;
REVOKE ALL ON FUNCTION public.platform_renewal_queue(integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.platform_renewal_queue(integer) TO authenticated;
COMMIT;
