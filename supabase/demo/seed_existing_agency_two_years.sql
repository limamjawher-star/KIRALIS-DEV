-- MANUAL DEMO ONLY: never run on a customer/production accounting workspace.
-- Guarded one-time seed, no schema changes, no real payments or signed contracts.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='90s';
SET LOCAL timezone='Africa/Tunis';
DO $demo$
DECLARE
 a uuid; actor uuid; anchor date:=current_date;
 cars uuid[]:='{}'; clients uuid[]:='{}';
 v uuid; c uuid; r uuid; sched uuid; exp uuid;
 i int; j int; k int; days int; mileage int; rate bigint; deposit bigint; total bigint;
 pickup timestamptz; returned timestamptz; started timestamptz;
 ref text; st public.reservation_status; method text; loc text;
 brands text[]:=ARRAY['Hyundai','Kia','Renault','Dacia','Peugeot','Volkswagen','Toyota','Fiat','Suzuki','Skoda','Hyundai','Kia','Renault','Dacia','Peugeot','Volkswagen','Toyota','Nissan','Citroen','MG'];
 models text[]:=ARRAY['i10','Picanto','Clio','Sandero','208','Polo','Yaris','500','Swift','Fabia','i20','Rio','Megane','Duster','2008','Golf','Corolla','Qashqai','C3','ZS'];
 categories text[]:=ARRAY['economy','economy','compact','economy','compact','compact','compact','economy','economy','compact','compact','compact','sedan','suv','suv','compact','sedan','suv','economy','suv'];
 first_names text[]:=ARRAY['Amine','Yasmine','Sami','Nour','Ahmed','Mariem','Karim','Ines','Mehdi','Salma','Tarek','Rim','Fares','Leila','Hedi','Sarra','Malek','Lina','Omar','Aya'];
 last_names text[]:=ARRAY['Ben Salem','Trabelsi','Mansour','Haddad','Gharbi','Saidi','Jaziri','Khelifi','Bouzid','Ayari','Hamdi','Mokni','Cherif'];
 cities text[]:=ARRAY['Tunis','Ariana','Ben Arous','La Marsa','Manouba','Nabeul','Sousse','Bizerte','Sfax','Hammamet'];
 locations text[]:=ARRAY['Tunis agency office','Tunis-Carthage airport','La Marsa office'];
BEGIN
 PERFORM pg_advisory_xact_lock(260112802);
 IF (SELECT count(*) FROM public.agencies)<>1 THEN RAISE EXCEPTION 'Demo seed requires exactly one agency'; END IF;
 SELECT id INTO a FROM public.agencies WHERE currency_code='TND';
 IF a IS NULL THEN RAISE EXCEPTION 'TND agency required'; END IF;
 IF (SELECT count(*) FROM public.agency_memberships m JOIN auth.users u ON u.id=m.user_id WHERE m.agency_id=a AND m.role='owner' AND m.status='active' AND u.email_confirmed_at IS NOT NULL)<>1 THEN RAISE EXCEPTION 'Exactly one verified active owner required'; END IF;
 SELECT m.user_id INTO actor FROM public.agency_memberships m JOIN auth.users u ON u.id=m.user_id WHERE m.agency_id=a AND m.role='owner' AND m.status='active' AND u.email_confirmed_at IS NOT NULL;
 IF EXISTS(SELECT 1 FROM public.vehicles WHERE agency_id=a AND plate_number LIKE 'DEMO-%') OR EXISTS(SELECT 1 FROM public.reservations WHERE agency_id=a AND reference_code LIKE 'DEMO-%') THEN RAISE EXCEPTION 'Demo seed already present; refusing duplicate'; END IF;
 IF (SELECT count(*) FROM public.vehicles WHERE agency_id=a)>1 OR (SELECT count(*) FROM public.customers WHERE agency_id=a)>1 OR EXISTS(SELECT 1 FROM public.reservations WHERE agency_id=a) OR EXISTS(SELECT 1 FROM public.finance_entries WHERE agency_id=a) OR EXISTS(SELECT 1 FROM public.maintenance_events WHERE agency_id=a) THEN RAISE EXCEPTION 'Agency has operational history; refusing to mix demo and real records'; END IF;
 -- Authorized maintenance session: owner attribution is required by existing guards.
 -- This does not create an Auth session or grant privileges; every synthetic row is labeled.
 PERFORM set_config('request.jwt.claim.sub',actor::text,true),set_config('request.jwt.claims',jsonb_build_object('sub',actor,'role','authenticated','aal','aal1')::text,true);
 IF NOT public.has_agency_role(a,ARRAY['owner']::public.agency_role[]) THEN RAISE EXCEPTION 'Owner guard failed'; END IF;
 started:=(anchor-740)::timestamp AT TIME ZONE 'Africa/Tunis';
 FOR i IN 1..160 LOOP
  INSERT INTO public.customers(agency_id,customer_type,full_name,company_name,email,phone,city,country_code,driver_license_expiry,notes,created_by,created_at,updated_at)
  VALUES(a,CASE WHEN i%13=0 THEN 'corporate'::public.customer_type ELSE 'individual'::public.customer_type END,
   first_names[(i-1)%20+1]||' '||last_names[((i-1)/20+i*3)%13+1]||' (Demo '||lpad(i::text,3,'0')||')',
   CASE WHEN i%13=0 THEN 'Demo Business '||i END,'kiralis-demo-'||i||'@example.invalid','000000'||lpad(i::text,4,'0'),cities[(i-1)%10+1],'TN',anchor+365+i%400,'SYNTHETIC DEMO — no real contact or identity document.',actor,
   started+greatest(0,(i-40)/7)*interval '39 days',started+greatest(0,(i-40)/7)*interval '39 days') RETURNING id INTO c;
  clients:=array_append(clients,c);
  IF i%4=0 THEN
   INSERT INTO public.customer_drivers(agency_id,customer_id,full_name,licence_issuing_country,licence_category,licence_expires_on,verification_status,verification_notes,created_by,created_at,updated_at)
   VALUES(a,c,first_names[(i+3)%20+1]||' '||last_names[i%13+1]||' (Demo driver '||i||')','TN','B',anchor+180+i,'pending','Synthetic driver; no actual licence verification.',actor,started+greatest(0,(i-40)/7)*interval '39 days',started+greatest(0,(i-40)/7)*interval '39 days');
  END IF;
 END LOOP;
 FOR i IN 1..20 LOOP
  rate:=(CASE categories[i] WHEN 'economy' THEN 75 WHEN 'compact' THEN 100 WHEN 'sedan' THEN 145 ELSE 180 END + (i%4)*5)*1000;
  deposit:=CASE categories[i] WHEN 'suv' THEN 1000000 WHEN 'sedan' THEN 800000 ELSE 500000 END;
  mileage:=16000+i*1900;
  INSERT INTO public.vehicles(agency_id,plate_number,brand,model,model_year,category,transmission,fuel_type,seats,odometer_km,daily_rate_minor,deposit_minor,currency_code,status,notes,created_by,created_at,updated_at,insurance_expires_on,technical_inspection_expires_on,vignette_expires_on,weekly_rate_minor,monthly_rate_minor)
  VALUES(a,'DEMO-'||lpad(i::text,3,'0'),brands[i],models[i],2020+i%5,categories[i],CASE WHEN i%3=0 THEN 'automatic' ELSE 'manual' END,CASE WHEN i IN (7,17) THEN 'hybrid' WHEN i%6=0 THEN 'diesel' ELSE 'petrol' END,5,mileage,rate,deposit,'TND','available','SYNTHETIC DEMO vehicle — not a real registration.',actor,started,started,
   anchor+CASE WHEN i=1 THEN -5 WHEN i<=4 THEN i*6 ELSE 90+i*11 END,anchor+CASE WHEN i=5 THEN 8 ELSE 120+i*8 END,anchor+60+i*7,rate*6,rate*24) RETURNING id INTO v;
  cars:=array_append(cars,v);
  INSERT INTO public.vehicle_seasonal_rates(agency_id,vehicle_id,label,start_date,end_date,daily_rate_minor,created_by,created_at,updated_at)
  SELECT a,v,'Demo summer season '||yr,make_date(yr,6,15),make_date(yr,9,15),rate*125/100,actor,started,started FROM generate_series(extract(year from anchor)::int-1,extract(year from anchor)::int+1) yr;
  FOR j IN 0..19 LOOP
   IF j=19 THEN pickup:=(anchor-6+i%2+time '09:00') AT TIME ZONE 'Africa/Tunis';days:=2;
   ELSE pickup:=(anchor-730+j*39+i%10+time '09:00') AT TIME ZONE 'Africa/Tunis';days:=3+(i*3+j*7)%10; END IF;
   returned:=pickup+make_interval(days=>days);
   c:=clients[1+(i*7+j*19)%least(160,40+j*7)];
   ref:='DEMO-H-'||lpad(i::text,2,'0')||'-'||lpad(j::text,2,'0');
   st:=CASE WHEN (i+j)%17=0 AND j<>19 THEN 'cancelled'::public.reservation_status ELSE 'active'::public.reservation_status END;
   total:=(CASE WHEN extract(month from pickup) IN (7,8) THEN rate*125/100 ELSE rate END)*days;
   loc:=locations[(i+j)%3+1];method:= (ARRAY['cash','bank_transfer','card_external'])[(i+j)%3+1];
   INSERT INTO public.reservations(agency_id,reference_code,vehicle_id,customer_id,status,pickup_at,return_at,pickup_location,return_location,currency_code,daily_rate_minor,subtotal_minor,tax_minor,discount_minor,total_minor,deposit_minor,notes,created_by,updated_by,created_at,updated_at)
   VALUES(a,ref,v,c,st,pickup,returned,loc,loc,'TND',total/days,total,0,0,total,deposit,'SYNTHETIC DEMO rental; no actual service or tax invoice.',actor,actor,pickup-interval '3 days',pickup-interval '3 days') RETURNING id INTO r;
   IF st='cancelled' THEN CONTINUE; END IF;
   INSERT INTO public.rental_contracts(agency_id,reservation_id,contract_number,status,created_by,created_at,updated_at) VALUES(a,r,'DEMO-C-'||lpad(i::text,2,'0')||'-'||lpad(j::text,2,'0'),'draft',actor,pickup-interval '1 day',pickup-interval '1 day');
   -- Keep handover history below the 500-record registry limit; selected historical rentals only.
   IF j<9 OR j=19 THEN
    INSERT INTO public.vehicle_handover_inspections(agency_id,reservation_id,inspection_kind,odometer_km,fuel_percent,exterior_condition,interior_condition,keys_count,documents_present,staff_attested,notes,recorded_by,created_at)
    VALUES(a,r,'pickup',mileage,90,'good','good',2,true,true,'Synthetic demo inspection; not an actual staff attestation.',actor,pickup);
    INSERT INTO public.vehicle_handover_inspections(agency_id,reservation_id,inspection_kind,odometer_km,fuel_percent,exterior_condition,interior_condition,keys_count,documents_present,staff_attested,notes,recorded_by,created_at)
    VALUES(a,r,'return',mileage+days*(70+i%6*10),65,CASE WHEN (i+j)%8=0 THEN 'minor_wear' ELSE 'good' END,'good',2,true,true,'Synthetic demo return; not an actual staff attestation.',actor,returned);
   END IF;
   INSERT INTO public.finance_entries(agency_id,reservation_id,request_id,kind,amount_minor,method,memo,recorded_by,created_at)
   VALUES(a,r,gen_random_uuid(),'rental_payment',total,method,'DEMO ONLY — synthetic rental payment',actor,pickup);
   IF (i+j)%2=0 THEN
    INSERT INTO public.finance_entries(agency_id,reservation_id,request_id,kind,amount_minor,method,memo,recorded_by,created_at)
    VALUES(a,r,gen_random_uuid(),'deposit_received',deposit,method,'DEMO ONLY — synthetic security deposit',actor,pickup);
    INSERT INTO public.finance_entries(agency_id,reservation_id,request_id,kind,amount_minor,method,memo,recorded_by,created_at)
    VALUES(a,r,gen_random_uuid(),'deposit_refunded',deposit,method,'DEMO ONLY — synthetic deposit return',actor,returned);
   END IF;
   UPDATE public.reservations SET status='completed' WHERE id=r AND agency_id=a;
   mileage:=mileage+days*(70+i%6*10);
   UPDATE public.vehicles SET odometer_km=mileage WHERE id=v AND agency_id=a;
  END LOOP;
  -- Two years of expenses and completed service records, plus an upcoming service.
  FOR k IN 1..2 LOOP
   pickup:=(anchor-580+k*210+i%20+time '10:00') AT TIME ZONE 'Africa/Tunis';
   INSERT INTO public.maintenance_events(agency_id,vehicle_id,request_id,kind,title,due_date,provider,notes,recorded_by,created_at)
   VALUES(a,v,gen_random_uuid(),'schedule',CASE k WHEN 1 THEN 'Demo oil and filter service' ELSE 'Demo tyre and brake inspection' END,pickup::date,'Demo workshop','Synthetic maintenance schedule',actor,pickup-interval '15 days') RETURNING id INTO sched;
   INSERT INTO public.finance_entries(agency_id,request_id,kind,amount_minor,method,memo,recorded_by,created_at)
   VALUES(a,gen_random_uuid(),'expense',(120+i*7+k*60)*1000,'cash','DEMO ONLY — synthetic service expense',actor,pickup) RETURNING id INTO exp;
   INSERT INTO public.maintenance_events(agency_id,vehicle_id,request_id,kind,schedule_id,title,observed_odometer_km,provider,notes,expense_id,recorded_by,created_at)
   VALUES(a,v,gen_random_uuid(),'complete',sched,CASE k WHEN 1 THEN 'Demo oil and filter service' ELSE 'Demo tyre and brake inspection' END,16000+i*1900+(mileage-16000-i*1900)*k/3,'Demo workshop','Synthetic completed service',exp,actor,pickup);
  END LOOP;
  INSERT INTO public.maintenance_events(agency_id,vehicle_id,request_id,kind,title,due_date,due_odometer_km,provider,notes,recorded_by,created_at)
  VALUES(a,v,gen_random_uuid(),'schedule','Demo scheduled inspection',anchor+CASE WHEN i=19 THEN -2 ELSE i*3 END,mileage+5000,'Demo workshop','Synthetic upcoming service',actor,now());
  -- Today's active rentals, confirmed future reservations and pending requests.
  IF i<=18 THEN
   st:=CASE WHEN i<=6 THEN 'active'::public.reservation_status WHEN i<=14 THEN 'confirmed'::public.reservation_status ELSE 'pending'::public.reservation_status END;
   pickup:=(anchor+CASE WHEN i<=6 THEN -1 ELSE 1+(i%7) END+time '09:00') AT TIME ZONE 'Africa/Tunis';
   days:=CASE WHEN i<=6 THEN 2+i ELSE 3+i%5 END;returned:=pickup+make_interval(days=>days);total:=rate*days;
   c:=clients[140+i];ref:='DEMO-L-'||lpad(i::text,2,'0');loc:=locations[i%3+1];
   INSERT INTO public.reservations(agency_id,reference_code,vehicle_id,customer_id,status,pickup_at,return_at,pickup_location,return_location,currency_code,daily_rate_minor,subtotal_minor,total_minor,deposit_minor,notes,created_by,updated_by,created_at,updated_at)
   VALUES(a,ref,v,c,st,pickup,returned,loc,loc,'TND',rate,total,total,deposit,'SYNTHETIC DEMO booking; not a real reservation.',actor,actor,least(now(),pickup-interval '1 day'),least(now(),pickup-interval '1 day')) RETURNING id INTO r;
   IF i<=14 THEN INSERT INTO public.rental_contracts(agency_id,reservation_id,contract_number,status,created_by,created_at,updated_at) VALUES(a,r,'DEMO-C-L-'||lpad(i::text,2,'0'),'draft',actor,least(now(),pickup-interval '1 day'),least(now(),pickup-interval '1 day')); END IF;
   IF i<=6 THEN
    INSERT INTO public.vehicle_handover_inspections(agency_id,reservation_id,inspection_kind,odometer_km,fuel_percent,exterior_condition,interior_condition,keys_count,documents_present,staff_attested,notes,recorded_by,created_at) VALUES(a,r,'pickup',mileage,90,'good','good',2,true,true,'Synthetic demo pickup; not an actual staff attestation.',actor,pickup);
    INSERT INTO public.finance_entries(agency_id,reservation_id,request_id,kind,amount_minor,method,memo,recorded_by,created_at) VALUES(a,r,gen_random_uuid(),'rental_payment',total/2,'cash','DEMO ONLY — synthetic partial payment',actor,pickup);
    INSERT INTO public.finance_entries(agency_id,reservation_id,request_id,kind,amount_minor,method,memo,recorded_by,created_at) VALUES(a,r,gen_random_uuid(),'deposit_received',deposit,'cash','DEMO ONLY — synthetic held deposit',actor,pickup);
    UPDATE public.vehicles SET status='rented' WHERE id=v AND agency_id=a;
   END IF;
  ELSIF i=19 THEN UPDATE public.vehicles SET status='maintenance' WHERE id=v AND agency_id=a; END IF;
 END LOOP;
 INSERT INTO public.audit_logs(agency_id,actor_user_id,action,entity_type,entity_id,metadata)
 VALUES(a,actor,'demo.seed_created','agency',a,jsonb_build_object('synthetic',true,'description','Manual two-year demo seed; generated history, not actual financial transactions or signatures.'));
END $demo$;
-- Only aggregate verification, no customer information.
SELECT jsonb_build_object('vehicles',(SELECT count(*) FROM public.vehicles WHERE plate_number LIKE 'DEMO-%'),'customers',(SELECT count(*) FROM public.customers WHERE email LIKE 'kiralis-demo-%@example.invalid'),'reservations',(SELECT count(*) FROM public.reservations WHERE reference_code LIKE 'DEMO-%'),'contracts',(SELECT count(*) FROM public.rental_contracts WHERE contract_number LIKE 'DEMO-%'),'handovers',(SELECT count(*) FROM public.vehicle_handover_inspections WHERE notes LIKE 'Synthetic demo%'),'finance',(SELECT count(*) FROM public.finance_entries WHERE memo LIKE 'DEMO ONLY%'),'maintenance',(SELECT count(*) FROM public.maintenance_events WHERE notes LIKE 'Synthetic%'),'drivers',(SELECT count(*) FROM public.customer_drivers WHERE verification_notes LIKE 'Synthetic driver%'),'seasonal_rates',(SELECT count(*) FROM public.vehicle_seasonal_rates WHERE label LIKE 'Demo summer%')) AS demo_counts;
COMMIT;
