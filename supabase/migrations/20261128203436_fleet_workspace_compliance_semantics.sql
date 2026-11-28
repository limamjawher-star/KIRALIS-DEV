CREATE OR REPLACE FUNCTION public.fleet_workspace_page(p_agency_id uuid, p_page integer DEFAULT 1, p_search text DEFAULT ''::text, p_status text DEFAULT 'all'::text, p_compliance text DEFAULT 'all'::text, p_category text DEFAULT 'all'::text, p_transmission text DEFAULT 'all'::text, p_fuel text DEFAULT 'all'::text, p_sort text DEFAULT 'newest'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
DECLARE tz text; today date; q text:=lower(btrim(coalesce(p_search,''))); compact_q text; result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_active_agency_member(p_agency_id) THEN RAISE EXCEPTION 'Agency access denied' USING ERRCODE='42501'; END IF;
 IF p_page IS NULL OR p_page NOT BETWEEN 1 AND 1000000 OR char_length(q)>120 OR p_status IS NULL OR p_status NOT IN ('all','available','rented','maintenance','retired') OR p_compliance IS NULL OR p_compliance NOT IN ('all','expired','expiring_soon','valid','not_provided') OR p_category IS NULL OR char_length(p_category)>100 OR p_transmission IS NULL OR p_transmission NOT IN ('all','manual','automatic') OR p_fuel IS NULL OR p_fuel NOT IN ('all','petrol','diesel','hybrid','electric','lpg') OR p_sort IS NULL OR p_sort NOT IN ('newest','oldest','rate_asc','rate_desc','mileage_asc','mileage_desc','brand_asc','year_desc') THEN RAISE EXCEPTION 'Invalid fleet filters' USING ERRCODE='22023'; END IF;
 SELECT timezone INTO STRICT tz FROM public.agencies WHERE id=p_agency_id;today:=(now() AT TIME ZONE tz)::date;compact_q:=regexp_replace(q,'[^[:alnum:]]','','g');
 WITH fleet AS MATERIALIZED (
 SELECT v.id,v.agency_id,v.plate_number,v.vin,v.brand,v.model,v.model_year,v.category,v.transmission,v.fuel_type,v.seats,v.odometer_km,v.daily_rate_minor,v.deposit_minor,v.currency_code,v.status,v.notes,v.created_by,v.created_at,v.updated_at,v.insurance_expires_on,v.technical_inspection_expires_on,v.vignette_expires_on,v.weekly_rate_minor,v.monthly_rate_minor,
 (SELECT count(*) FROM unnest(ARRAY[v.insurance_expires_on,v.technical_inspection_expires_on,v.vignette_expires_on]) d WHERE d<today) expired,
 (SELECT count(*) FROM unnest(ARRAY[v.insurance_expires_on,v.technical_inspection_expires_on,v.vignette_expires_on]) d WHERE d BETWEEN today AND today+30) soon,
 (SELECT count(*) FROM unnest(ARRAY[v.insurance_expires_on,v.technical_inspection_expires_on,v.vignette_expires_on]) d WHERE d IS NULL) missing
 FROM public.vehicles v WHERE v.agency_id=p_agency_id
 ), filtered AS (
 SELECT * FROM fleet WHERE (p_status='all' OR status::text=p_status) AND (p_category='all' OR lower(btrim(category))=lower(btrim(p_category))) AND (p_transmission='all' OR transmission=p_transmission) AND (p_fuel='all' OR fuel_type=p_fuel)
 AND (p_compliance='all' OR (p_compliance='expired' AND expired>0) OR (p_compliance='expiring_soon' AND soon>0) OR (p_compliance='valid' AND expired=0 AND soon=0 AND missing<3) OR (p_compliance='not_provided' AND expired=0 AND soon=0 AND missing=3))
 AND (q='' OR (compact_q<>'' AND strpos(regexp_replace(lower(plate_number),'[^[:alnum:]]','','g'),compact_q)>0) OR NOT EXISTS(SELECT 1 FROM regexp_split_to_table(q,'[[:space:]]+') term WHERE strpos(lower(concat_ws(' ',plate_number,brand,model,vin,category,model_year)),term)=0))
 ), counts AS (SELECT count(*) n FROM filtered), clamped AS (SELECT n,least(p_page,greatest(1,ceil(n::numeric/25)::integer)) page FROM counts),
 ranked AS (SELECT f.*,row_number() OVER(ORDER BY CASE WHEN p_sort='newest' THEN created_at END DESC,CASE WHEN p_sort='oldest' THEN created_at END ASC,CASE WHEN p_sort='rate_asc' THEN daily_rate_minor END ASC,CASE WHEN p_sort='rate_desc' THEN daily_rate_minor END DESC,CASE WHEN p_sort='mileage_asc' THEN odometer_km END ASC,CASE WHEN p_sort='mileage_desc' THEN odometer_km END DESC,CASE WHEN p_sort='year_desc' THEN coalesce(model_year,0) END DESC,CASE WHEN p_sort IN ('brand_asc','rate_asc','rate_desc','mileage_asc','mileage_desc','year_desc') THEN lower(brand) END,CASE WHEN p_sort='brand_asc' THEN lower(model) END,id) rank_no FROM filtered f),
 page_rows AS (SELECT * FROM ranked WHERE rank_no>((SELECT page FROM clamped)-1)*25 AND rank_no<=(SELECT page FROM clamped)*25),
 summary AS (SELECT jsonb_build_object('totalCount',count(*),'availableCount',count(*) FILTER(WHERE status='available'),'rentedCount',count(*) FILTER(WHERE status='rented'),'maintenanceCount',count(*) FILTER(WHERE status='maintenance'),'retiredCount',count(*) FILTER(WHERE status='retired')) counts,
 jsonb_build_object('referenceDate',today,'timeZone',tz,'warningThresholdDays',30,'vehiclesWithExpiredCount',count(*) FILTER(WHERE expired>0),'vehiclesWithExpiringSoonCount',count(*) FILTER(WHERE soon>0),'vehiclesValidCount',count(*) FILTER(WHERE expired=0 AND soon=0 AND missing<3),'vehiclesNotProvidedCount',count(*) FILTER(WHERE expired=0 AND soon=0 AND missing=3),'expiredDocumentsCount',coalesce(sum(expired),0),'expiringSoonDocumentsCount',coalesce(sum(soon),0)) compliance,
 coalesce(bool_or(missing>0),false) incomplete FROM fleet)
 SELECT jsonb_build_object('agencyId',p_agency_id,'page',c.page,'count',c.n,'summary',s.counts,'compliance',s.compliance,'incompleteCompliance',s.incomplete,'categories',coalesce((SELECT jsonb_agg(category ORDER BY category) FROM (SELECT DISTINCT category FROM fleet ORDER BY category LIMIT 200) d),'[]'::jsonb),
 'vehicles',coalesce((SELECT jsonb_agg(to_jsonb(r)-'expired'-'soon'-'missing'-'rank_no' ORDER BY rank_no) FROM page_rows r),'[]'::jsonb)) INTO result FROM clamped c CROSS JOIN summary s;
 RETURN result;
END $function$
