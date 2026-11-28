-- ISOLATED EMPTY test database ONLY. Never execute on production.
-- Requires full current migrations; psql -v ON_ERROR_STOP=1 -f this_file.sql
-- Entire fixture matrix is a single transaction, rolled back on success or error.
BEGIN;
SET LOCAL statement_timeout='60s';
DO $test$
DECLARE
 a uuid; b uuid; oa uuid:=gen_random_uuid(); ob uuid:=gen_random_uuid();
 mgr uuid:=gen_random_uuid(); ag uuid:=gen_random_uuid(); suspended uuid:=gen_random_uuid();
 adm uuid:=gen_random_uuid(); outsider uuid:=gen_random_uuid();
 va uuid; vb uuid; ca uuid; cb uuid; n bigint; denied boolean; t text;
 booking_id uuid; trial_version integer;
BEGIN
 IF EXISTS(SELECT 1 FROM public.agencies) OR EXISTS(SELECT 1 FROM auth.users) THEN
   RAISE EXCEPTION 'Refusing nonempty database: isolated test project only';
 END IF;
 PERFORM set_config('request.jwt.claims','{}',true);
 INSERT INTO auth.users(id,instance_id,aud,role,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 SELECT id,'00000000-0000-0000-0000-000000000000'::uuid,'authenticated','authenticated',id::text||'@example.test',now(),'{}'::jsonb,'{}'::jsonb,now(),now()
 FROM unnest(ARRAY[oa,ob,mgr,ag,suspended,adm,outsider]) AS ids(id);
 INSERT INTO public.platform_administrators(user_id) VALUES(adm);
 UPDATE kiralis_private.commercial_configuration SET enforce_writes=true WHERE singleton;
 -- Registration must succeed even with enforcement enabled, but remains pending.
 EXECUTE 'SET LOCAL ROLE authenticated';
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',oa,'role','authenticated','aal','aal1')::text,true);
 SELECT id INTO a FROM public.create_agency('Test Agency A','test-agency-a',p_default_locale=>'en');
 IF a IS NULL OR NOT public.has_agency_role(a,ARRAY['owner']::public.agency_role[]) THEN RAISE EXCEPTION 'Agency A onboarding failed'; END IF;
 denied:=false;
 BEGIN
  INSERT INTO public.vehicles(agency_id,plate_number,brand,model,daily_rate_minor,created_by) VALUES(a,'TEST-A-PENDING','Test','Vehicle',100000,oa);
 EXCEPTION WHEN insufficient_privilege THEN denied:=true;
 END;
 IF NOT denied THEN RAISE EXCEPTION 'Pending agency write permitted'; END IF;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',ob,'role','authenticated','aal','aal1')::text,true);
 SELECT id INTO b FROM public.create_agency('Test Agency B','test-agency-b',p_default_locale=>'en');
 IF b IS NULL OR b=a THEN RAISE EXCEPTION 'Agency B onboarding failed'; END IF;
 -- Platform registry alone is insufficient at AAL1.
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',adm,'role','authenticated','aal','aal1')::text,true);
 denied:=false;
 BEGIN PERFORM public.platform_commercial_overview(0); EXCEPTION WHEN insufficient_privilege THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'AAL1 admin bypass'; END IF;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',adm,'role','authenticated','aal','aal2')::text,true);
 PERFORM public.platform_commercial_overview(0);
 PERFORM public.set_commercial_agency_status(a,1,'approved');
 PERFORM public.set_commercial_agency_status(b,1,'approved');
 -- Privileged fixture provisioning, not an application API.
 EXECUTE 'RESET ROLE';
 PERFORM set_config('request.jwt.claims','{}',true);
 INSERT INTO public.agency_memberships(agency_id,user_id,role,status,invited_by) VALUES
 (a,mgr,'manager','active',oa),(a,ag,'agent','active',oa),(a,suspended,'agent','suspended',oa);
 EXECUTE 'SET LOCAL ROLE authenticated';
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',oa,'role','authenticated','aal','aal1')::text,true);
 INSERT INTO public.vehicles(agency_id,plate_number,brand,model,daily_rate_minor,deposit_minor,created_by) VALUES(a,'TEST-A-001','Test','Vehicle',100000,500000,oa) RETURNING id INTO va;
 INSERT INTO public.customers(agency_id,full_name,phone,created_by) VALUES(a,'Synthetic A','+21600000001',oa) RETURNING id INTO ca;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',ob,'role','authenticated','aal','aal1')::text,true);
 INSERT INTO public.vehicles(agency_id,plate_number,brand,model,daily_rate_minor,deposit_minor,created_by) VALUES(b,'TEST-B-001','Test','Vehicle',100000,500000,ob) RETURNING id INTO vb;
 INSERT INTO public.customers(agency_id,full_name,phone,created_by) VALUES(b,'Synthetic B','+21600000002',ob) RETURNING id INTO cb;
 SELECT count(*) INTO n FROM public.vehicles WHERE id IN(va,vb);
 IF n<>1 OR EXISTS(SELECT 1 FROM public.vehicles WHERE id=va) THEN RAISE EXCEPTION 'Owner B fleet isolation failed'; END IF;
 IF EXISTS(SELECT 1 FROM public.customers WHERE id=ca) THEN RAISE EXCEPTION 'Owner B customer isolation failed'; END IF;
 denied:=false;
 BEGIN
  INSERT INTO public.customers(agency_id,full_name,phone,created_by) VALUES(a,'Cross tenant','+21600000003',ob);
 EXCEPTION WHEN insufficient_privilege THEN denied:=true;
 END;
 IF NOT denied THEN RAISE EXCEPTION 'Cross-tenant insert permitted'; END IF;
 UPDATE public.vehicles SET brand='Forbidden' WHERE id=va;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>0 THEN RAISE EXCEPTION 'Cross-tenant update permitted'; END IF;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',mgr,'role','authenticated','aal','aal1')::text,true);
 IF NOT public.has_agency_role(a,ARRAY['manager']::public.agency_role[]) OR public.has_agency_role(a,ARRAY['owner']::public.agency_role[]) THEN RAISE EXCEPTION 'Manager role invalid'; END IF;
 UPDATE public.vehicles SET brand='Manager updated' WHERE id=va;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION 'Manager positive write failed'; END IF;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',ag,'role','authenticated','aal','aal1')::text,true);
 IF NOT EXISTS(SELECT 1 FROM public.vehicles WHERE id=va) THEN RAISE EXCEPTION 'Agent read denied'; END IF;
 UPDATE public.vehicles SET brand='Agent forbidden' WHERE id=va;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>0 THEN RAISE EXCEPTION 'Agent vehicle write permitted'; END IF;
 denied:=false;
 BEGIN PERFORM public.list_agency_members(a); EXCEPTION WHEN insufficient_privilege THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Agent owner RPC permitted'; END IF;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',suspended,'role','authenticated','aal','aal1')::text,true);
 IF public.is_active_agency_member(a) OR EXISTS(SELECT 1 FROM public.vehicles WHERE id=va) THEN RAISE EXCEPTION 'Suspended member read permitted'; END IF;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',oa,'role','authenticated','aal','aal1')::text,true);
 IF EXISTS(SELECT 1 FROM public.vehicles WHERE id=vb) OR EXISTS(SELECT 1 FROM public.customers WHERE id=cb) THEN RAISE EXCEPTION 'Owner A isolation failed'; END IF;
 -- Reservation creation calculates price on the server and rejects a customer from another tenant.
 denied:=false;
 BEGIN
  PERFORM public.create_agency_reservation_secure(va,cb,now()+interval '1 day',now()+interval '2 days','Office','Office','',100000,500000);
 EXCEPTION WHEN insufficient_privilege THEN denied:=true;
 END;
 IF NOT denied THEN RAISE EXCEPTION 'Cross-tenant reservation permitted'; END IF;
 -- Expiry fixture modifies only the isolated transaction.
 EXECUTE 'RESET ROLE';
 PERFORM set_config('request.jwt.claims','{}',true);
 UPDATE public.agency_subscriptions SET trial_started_at=now()-interval '2 months',trial_ends_at=now()-interval '1 month' WHERE agency_id=a;
 EXECUTE 'SET LOCAL ROLE authenticated';
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',oa,'role','authenticated','aal','aal1')::text,true);
 IF (public.agency_commercial_access(a)->>'status') IS DISTINCT FROM 'expired' THEN RAISE EXCEPTION 'Expiry status incorrect'; END IF;
 denied:=false;
 BEGIN
  UPDATE public.vehicles SET brand='Expired forbidden' WHERE id=va;
 EXCEPTION WHEN insufficient_privilege THEN denied:=true;
 END;
 IF NOT denied THEN RAISE EXCEPTION 'Expired write not explicitly denied'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.vehicles WHERE id=va) THEN RAISE EXCEPTION 'Expired workspace read access lost'; END IF;
 PERFORM public.create_support_request(a,gen_random_uuid(),'billing','Trial expired','Synthetic support request for expiry test');
 EXECUTE 'RESET ROLE';
 PERFORM set_config('request.jwt.claims','{}',true);
 RAISE NOTICE 'Isolated role, tenant and subscription fixture assertions passed';
END
$test$;
ROLLBACK;
