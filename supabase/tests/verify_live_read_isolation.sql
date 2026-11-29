-- Read-only role/JWT simulation; no user records are created and no business rows are modified.
-- Run as the trusted database operator, not a browser user. An error is a failed assertion.
-- Requires at least one active owner; does not substitute for real signed-in sessions.
DO $test$
DECLARE
  outsider uuid := gen_random_uuid();
  aid uuid;
  owner_id uuid;
  n bigint;
  t text;
  denied boolean;
BEGIN
  SELECT agency_id,user_id INTO STRICT aid,owner_id FROM public.agency_memberships WHERE role='owner' AND status='active' LIMIT 1;
  IF EXISTS(SELECT 1 FROM auth.users WHERE id=outsider) THEN RAISE EXCEPTION 'Synthetic identity collision'; END IF;
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',outsider,'role','authenticated','aal','aal2')::text,true);
  IF current_user <> 'authenticated' OR auth.uid() IS DISTINCT FROM outsider THEN RAISE EXCEPTION 'Role simulation invalid'; END IF;
  FOREACH t IN ARRAY ARRAY['agencies','agency_memberships','vehicles','customers','reservations','audit_logs','vehicle_seasonal_rates','customer_drivers','rental_contracts','vehicle_handover_inspections','agency_invitations','finance_entries','maintenance_events','platform_administrators','agency_subscriptions','subscription_term_events'] LOOP
    BEGIN
      EXECUTE format('SELECT count(*) FROM public.%I',t) INTO n;
      IF n<>0 THEN RAISE EXCEPTION 'Outsider read leak: %',t; END IF;
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
  END LOOP;
  IF public.is_active_agency_member(aid) OR public.has_agency_role(aid,ARRAY['owner','manager','agent']::public.agency_role[]) THEN RAISE EXCEPTION 'Outsider role bypass'; END IF;
  FOREACH t IN ARRAY ARRAY['SELECT public.agency_commercial_access($1)','SELECT * FROM public.list_agency_members($1)','SELECT public.list_support_requests($1,0)','SELECT public.list_support_requests(NULL::uuid,0)','SELECT public.platform_commercial_overview(0)','SELECT public.platform_subscription_directory(0)','SELECT public.platform_renewal_queue(0)'] LOOP
    denied:=false;
    BEGIN
      IF position('$1' in t)>0 THEN EXECUTE t USING aid; ELSE EXECUTE t; END IF;
    EXCEPTION WHEN insufficient_privilege THEN denied:=true;
    END;
    IF NOT denied THEN RAISE EXCEPTION 'Outsider RPC unexpectedly succeeded'; END IF;
  END LOOP;
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',owner_id,'role','authenticated','aal','aal1')::text,true);
  IF NOT public.has_agency_role(aid,ARRAY['owner']::public.agency_role[]) THEN RAISE EXCEPTION 'Owner role positive control failed'; END IF;
  SELECT count(*) INTO n FROM public.agencies WHERE id=aid;
  IF n<>1 THEN RAISE EXCEPTION 'Owner read positive control failed'; END IF;
  PERFORM public.agency_commercial_access(aid);
  EXECUTE 'RESET ROLE';
  PERFORM set_config('request.jwt.claims','{}',true);
END
$test$;
