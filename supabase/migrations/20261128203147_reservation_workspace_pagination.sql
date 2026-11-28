CREATE FUNCTION public.reservation_workspace_page(p_agency_id uuid,p_page integer DEFAULT 1,p_status text DEFAULT 'all',p_search text DEFAULT '',p_vehicle_search text DEFAULT '',p_customer_search text DEFAULT '')
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path='' AS $fn$
DECLARE q text:=lower(btrim(coalesce(p_search,''))); vq text:=lower(btrim(coalesce(p_vehicle_search,''))); cq text:=lower(btrim(coalesce(p_customer_search,''))); result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_active_agency_member(p_agency_id) THEN RAISE EXCEPTION 'Agency access denied' USING ERRCODE='42501'; END IF;
 IF p_page IS NULL OR p_page NOT BETWEEN 1 AND 1000000 OR p_status IS NULL OR p_status NOT IN ('all','draft','pending','confirmed','active','completed','cancelled') OR greatest(char_length(q),char_length(vq),char_length(cq))>120 THEN RAISE EXCEPTION 'Invalid reservation filters' USING ERRCODE='22023'; END IF;
 WITH filtered AS MATERIALIZED (
 SELECT r.id,r.agency_id,r.reference_code,r.vehicle_id,r.customer_id,r.status,r.pickup_at,r.return_at,r.currency_code,r.total_minor,r.deposit_minor
 FROM public.reservations r JOIN public.vehicles v ON (v.agency_id,v.id)=(r.agency_id,r.vehicle_id) JOIN public.customers c ON (c.agency_id,c.id)=(r.agency_id,r.customer_id)
 WHERE r.agency_id=p_agency_id AND (p_status='all' OR r.status::text=p_status)
 AND (q='' OR NOT EXISTS(SELECT 1 FROM regexp_split_to_table(q,'[[:space:]]+') term WHERE strpos(lower(concat_ws(' ',r.reference_code,v.brand,v.model,v.plate_number,c.full_name,c.company_name)),term)=0))
 ), counts AS (SELECT count(*) n FROM filtered), clamped AS (SELECT n,least(p_page,greatest(1,ceil(n::numeric/25)::integer)) page FROM counts),
 page_rows AS (SELECT * FROM filtered ORDER BY pickup_at DESC,id LIMIT 25 OFFSET ((SELECT page FROM clamped)-1)*25),
 vehicle_options AS (SELECT id FROM public.vehicles WHERE agency_id=p_agency_id AND status NOT IN ('retired','maintenance') AND (vq='' OR strpos(lower(concat_ws(' ',brand,model,plate_number)),vq)>0) ORDER BY plate_number,id LIMIT 100),
 customer_options AS (SELECT id FROM public.customers WHERE agency_id=p_agency_id AND (cq='' OR strpos(lower(concat_ws(' ',full_name,company_name,phone,email)),cq)>0) ORDER BY full_name,id LIMIT 100),
 stats AS (SELECT count(*) total,count(*) FILTER(WHERE status IN ('draft','pending')) pending,count(*) FILTER(WHERE status='confirmed') confirmed,count(*) FILTER(WHERE status='active') active FROM public.reservations WHERE agency_id=p_agency_id)
 SELECT jsonb_build_object('agencyId',p_agency_id,'page',c.page,'count',c.n,
 'reservations',coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY r.pickup_at DESC,r.id) FROM page_rows r),'[]'::jsonb),
 'vehicles',coalesce((SELECT jsonb_agg(jsonb_build_object('id',v.id,'brand',v.brand,'model',v.model,'plate_number',v.plate_number,'status',v.status) ORDER BY v.plate_number,v.id) FROM public.vehicles v WHERE v.agency_id=p_agency_id AND (v.id IN(SELECT id FROM vehicle_options) OR v.id IN(SELECT vehicle_id FROM page_rows))),'[]'::jsonb),
 'customers',coalesce((SELECT jsonb_agg(jsonb_build_object('id',x.id,'customer_type',x.customer_type,'company_name',x.company_name,'full_name',x.full_name) ORDER BY x.full_name,x.id) FROM public.customers x WHERE x.agency_id=p_agency_id AND (x.id IN(SELECT id FROM customer_options) OR x.id IN(SELECT customer_id FROM page_rows))),'[]'::jsonb),
 'vehicleOptions',coalesce((SELECT jsonb_agg(id) FROM vehicle_options),'[]'::jsonb),'customerOptions',coalesce((SELECT jsonb_agg(id) FROM customer_options),'[]'::jsonb),
 'stats',to_jsonb(s)) INTO result FROM clamped c CROSS JOIN stats s;
 RETURN result;
END $fn$;
REVOKE ALL ON FUNCTION public.reservation_workspace_page(uuid,integer,text,text,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.reservation_workspace_page(uuid,integer,text,text,text,text) TO authenticated;