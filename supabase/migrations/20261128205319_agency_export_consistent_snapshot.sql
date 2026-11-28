CREATE FUNCTION public.agency_export_snapshot(p_agency_id uuid,p_dataset text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path='' AS $fn$
DECLARE cols text; result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_agency_role(p_agency_id,ARRAY['owner']::public.agency_role[]) THEN RAISE EXCEPTION 'Agency owner required' USING ERRCODE='42501'; END IF;
 cols:=CASE p_dataset
 WHEN 'vehicles' THEN '"id","plate_number","vin","brand","model","model_year","category","transmission","fuel_type","seats","odometer_km","daily_rate_minor","deposit_minor","currency_code","status","insurance_expires_on","technical_inspection_expires_on","vignette_expires_on","weekly_rate_minor","monthly_rate_minor","created_at","updated_at"'
 WHEN 'customers' THEN '"id","customer_type","full_name","company_name","email","phone","driver_license_expiry","city","country_code","created_at","updated_at"'
 WHEN 'customer_drivers' THEN '"id","customer_id","full_name","licence_issuing_country","licence_category","licence_expires_on","verification_status","is_active","created_at","updated_at"'
 WHEN 'vehicle_seasonal_rates' THEN '"id","vehicle_id","label","start_date","end_date","daily_rate_minor","is_active","created_at","updated_at"'
 WHEN 'reservations' THEN '"id","reference_code","vehicle_id","customer_id","status","pickup_at","return_at","currency_code","daily_rate_minor","subtotal_minor","tax_minor","discount_minor","total_minor","deposit_minor","created_at","updated_at"'
 WHEN 'rental_contracts' THEN '"id","reservation_id","contract_number","status","template_version","created_at","updated_at"'
 WHEN 'vehicle_handover_inspections' THEN '"id","reservation_id","inspection_kind","odometer_km","fuel_percent","exterior_condition","interior_condition","keys_count","documents_present","staff_attested","created_at"'
 WHEN 'finance_entries' THEN '"id","reservation_id","kind","amount_minor","currency_code","method","created_at"'
 WHEN 'maintenance_events' THEN '"id","vehicle_id","kind","schedule_id","title","due_date","due_odometer_km","observed_odometer_km","expense_id","created_at"'
 ELSE NULL END;
 IF cols IS NULL THEN RAISE EXCEPTION 'Invalid dataset' USING ERRCODE='22023'; END IF;
 EXECUTE format('WITH selected AS MATERIALIZED (SELECT %s FROM public.%I WHERE agency_id=$1 ORDER BY id LIMIT 5001), counted AS (SELECT count(*) n FROM selected), payload AS (SELECT CASE WHEN n<=5000 THEN (SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY s.id),''[]''::jsonb) FROM selected s) ELSE NULL END records,n FROM counted) SELECT CASE WHEN n>5000 OR octet_length(records::text)>1900000 THEN jsonb_build_object(''agencyId'',$1,''dataset'',$2,''tooLarge'',true) ELSE jsonb_build_object(''agencyId'',$1,''dataset'',$2,''tooLarge'',false,''count'',n,''records'',records,''exportedAt'',statement_timestamp()) END FROM payload',cols,p_dataset) INTO result USING p_agency_id,p_dataset;
 RETURN result;
END $fn$;
REVOKE ALL ON FUNCTION public.agency_export_snapshot(uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.agency_export_snapshot(uuid,text) TO authenticated;