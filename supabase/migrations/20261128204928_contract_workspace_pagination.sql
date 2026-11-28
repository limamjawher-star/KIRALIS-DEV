CREATE FUNCTION public.contract_workspace_page(p_agency_id uuid,p_contract_page integer DEFAULT 1,p_contract_search text DEFAULT '',p_inspection_page integer DEFAULT 1,p_inspection_search text DEFAULT '',p_inspection_kind text DEFAULT 'all',p_candidate_search text DEFAULT '')
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path='' AS $fn$
DECLARE q text:=lower(btrim(coalesce(p_contract_search,''))); hq text:=lower(btrim(coalesce(p_inspection_search,''))); cq text:=lower(btrim(coalesce(p_candidate_search,''))); result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_active_agency_member(p_agency_id) THEN RAISE EXCEPTION 'Agency access denied' USING ERRCODE='42501'; END IF;
 IF p_contract_page IS NULL OR p_contract_page NOT BETWEEN 1 AND 1000000 OR p_inspection_page IS NULL OR p_inspection_page NOT BETWEEN 1 AND 1000000 OR greatest(char_length(q),char_length(hq),char_length(cq))>120 OR p_inspection_kind IS NULL OR p_inspection_kind NOT IN ('all','pickup','return') THEN RAISE EXCEPTION 'Invalid contract filters' USING ERRCODE='22023'; END IF;
 WITH bookings AS MATERIALIZED (
 SELECT r.id,r.agency_id,r.reference_code,r.vehicle_id,r.customer_id,r.status,r.pickup_at,r.return_at,
 lower(concat_ws(' ',r.reference_code,v.brand,v.model,v.plate_number,c.full_name,c.company_name)) search_text,
 k.id contract_id,p.id pickup_id,h.id return_id
 FROM public.reservations r JOIN public.vehicles v ON (v.agency_id,v.id)=(r.agency_id,r.vehicle_id) JOIN public.customers c ON (c.agency_id,c.id)=(r.agency_id,r.customer_id)
 LEFT JOIN public.rental_contracts k ON (k.agency_id,k.reservation_id)=(r.agency_id,r.id)
 LEFT JOIN public.vehicle_handover_inspections p ON (p.agency_id,p.reservation_id)=(r.agency_id,r.id) AND p.inspection_kind='pickup'
 LEFT JOIN public.vehicle_handover_inspections h ON (h.agency_id,h.reservation_id)=(r.agency_id,r.id) AND h.inspection_kind='return'
 WHERE r.agency_id=p_agency_id
 ), contract_filtered AS MATERIALIZED (
 SELECT k.* FROM public.rental_contracts k JOIN bookings b ON b.id=k.reservation_id WHERE k.agency_id=p_agency_id AND (q='' OR NOT EXISTS(SELECT 1 FROM regexp_split_to_table(q,'[[:space:]]+') t WHERE strpos(lower(k.contract_number)||' '||b.search_text,t)=0))
 ), inspection_filtered AS MATERIALIZED (
 SELECT h.* FROM public.vehicle_handover_inspections h JOIN bookings b ON b.id=h.reservation_id WHERE h.agency_id=p_agency_id AND (p_inspection_kind='all' OR h.inspection_kind::text=p_inspection_kind) AND (hq='' OR NOT EXISTS(SELECT 1 FROM regexp_split_to_table(hq,'[[:space:]]+') t WHERE strpos(b.search_text||' '||b.id::text,t)=0))
 ), counts AS (SELECT (SELECT count(*) FROM contract_filtered) cn,(SELECT count(*) FROM inspection_filtered) hn),
 pages AS (SELECT cn,hn,least(p_contract_page,greatest(1,ceil(cn::numeric/25)::integer)) cp,least(p_inspection_page,greatest(1,ceil(hn::numeric/25)::integer)) hp FROM counts),
 contracts AS (SELECT * FROM contract_filtered ORDER BY created_at DESC,id LIMIT 25 OFFSET ((SELECT cp FROM pages)-1)*25),
 history AS (SELECT * FROM inspection_filtered ORDER BY created_at DESC,id LIMIT 25 OFFSET ((SELECT hp FROM pages)-1)*25),
 matched AS (SELECT * FROM bookings WHERE cq='' OR NOT EXISTS(SELECT 1 FROM regexp_split_to_table(cq,'[[:space:]]+') t WHERE strpos(search_text,t)=0)),
 draft_options AS (SELECT id FROM matched WHERE status IN ('confirmed','active','completed') AND contract_id IS NULL ORDER BY pickup_at DESC,id LIMIT 100),
 pickup_options AS (SELECT id FROM matched WHERE status IN ('confirmed','active') AND pickup_id IS NULL ORDER BY pickup_at DESC,id LIMIT 100),
 return_options AS (SELECT id FROM matched WHERE status IN ('active','completed') AND pickup_id IS NOT NULL AND return_id IS NULL ORDER BY pickup_at DESC,id LIMIT 100),
 selected AS (SELECT * FROM bookings WHERE id IN (SELECT reservation_id FROM contracts UNION SELECT reservation_id FROM history UNION SELECT id FROM draft_options UNION SELECT id FROM pickup_options UNION SELECT id FROM return_options)),
 paired AS (SELECT h.* FROM public.vehicle_handover_inspections h WHERE h.agency_id=p_agency_id AND h.inspection_kind='pickup' AND h.reservation_id IN (SELECT reservation_id FROM history WHERE inspection_kind='return' UNION SELECT id FROM return_options))
 SELECT jsonb_build_object('agencyId',p_agency_id,'contractPage',pg.cp,'contractCount',pg.cn,'inspectionPage',pg.hp,'inspectionCount',pg.hn,
 'contracts',coalesce((SELECT jsonb_agg(to_jsonb(k)-'created_by' ORDER BY k.created_at DESC,k.id) FROM contracts k),'[]'::jsonb),
 'inspections',coalesce((SELECT jsonb_agg(to_jsonb(h)-'recorded_by' ORDER BY h.created_at DESC,h.id) FROM history h),'[]'::jsonb),
 'paired',coalesce((SELECT jsonb_agg(to_jsonb(h)-'recorded_by') FROM paired h),'[]'::jsonb),
 'reservations',coalesce((SELECT jsonb_agg(to_jsonb(b)-'search_text'-'contract_id'-'pickup_id'-'return_id' ORDER BY b.pickup_at DESC,b.id) FROM selected b),'[]'::jsonb),
 'vehicles',coalesce((SELECT jsonb_agg(jsonb_build_object('id',v.id,'brand',v.brand,'model',v.model,'plate_number',v.plate_number,'odometer_km',v.odometer_km)) FROM public.vehicles v WHERE v.agency_id=p_agency_id AND v.id IN(SELECT vehicle_id FROM selected)),'[]'::jsonb),
 'customers',coalesce((SELECT jsonb_agg(jsonb_build_object('id',c.id,'customer_type',c.customer_type,'company_name',c.company_name,'full_name',c.full_name)) FROM public.customers c WHERE c.agency_id=p_agency_id AND c.id IN(SELECT customer_id FROM selected)),'[]'::jsonb),
 'draftOptions',coalesce((SELECT jsonb_agg(id) FROM draft_options),'[]'::jsonb),'pickupOptions',coalesce((SELECT jsonb_agg(id) FROM pickup_options),'[]'::jsonb),'returnOptions',coalesce((SELECT jsonb_agg(id) FROM return_options),'[]'::jsonb),
 'stats',jsonb_build_object('contracts',(SELECT count(*) FROM bookings WHERE contract_id IS NOT NULL),'eligible',(SELECT count(*) FROM bookings WHERE status IN ('confirmed','active','completed') AND contract_id IS NULL),'pending',(SELECT count(*) FROM bookings WHERE status IN ('pending','draft')))) INTO result FROM pages pg;
 RETURN result;
END $fn$;
REVOKE ALL ON FUNCTION public.contract_workspace_page(uuid,integer,text,integer,text,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.contract_workspace_page(uuid,integer,text,integer,text,text,text) TO authenticated;