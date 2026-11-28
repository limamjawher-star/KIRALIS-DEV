CREATE FUNCTION public.maintenance_workspace_page(p_agency_id uuid,p_page integer DEFAULT 1,p_status text DEFAULT 'all',p_search text DEFAULT '',p_option_search text DEFAULT '')
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path='' AS $fn$
DECLARE tz text; today date; q text:=lower(btrim(coalesce(p_search,''))); opt text:=lower(btrim(coalesce(p_option_search,''))); result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_agency_role(p_agency_id,ARRAY['owner','manager']::public.agency_role[]) THEN RAISE EXCEPTION 'Maintenance access denied' USING ERRCODE='42501'; END IF;
 IF p_page IS NULL OR p_page NOT BETWEEN 1 AND 1000000 OR p_status IS NULL OR p_status NOT IN ('all','scheduled','due','overdue','completed','cancelled') OR char_length(q)>120 OR char_length(opt)>120 THEN RAISE EXCEPTION 'Invalid maintenance filters' USING ERRCODE='22023'; END IF;
 SELECT timezone INTO STRICT tz FROM public.agencies WHERE id=p_agency_id; today:=(now() AT TIME ZONE tz)::date;
 WITH jobs AS MATERIALIZED (
 SELECT s.id,s.vehicle_id,s.title,s.created_at,to_jsonb(s)-'recorded_by' schedule,CASE WHEN r.id IS NULL THEN NULL ELSE to_jsonb(r)-'recorded_by' END resolution,
 CASE WHEN r.kind='complete' THEN 'completed' WHEN r.kind='cancel' THEN 'cancelled' WHEN s.due_date<today OR s.due_odometer_km<v.odometer_km THEN 'overdue' WHEN s.due_date=today OR s.due_odometer_km=v.odometer_km THEN 'due' ELSE 'scheduled' END status,
 lower(concat_ws(' ',s.title,v.brand,v.model,v.plate_number,s.provider,r.provider)) search_text,
 r.expense_id
 FROM public.maintenance_events s JOIN public.vehicles v ON (v.agency_id,v.id)=(s.agency_id,s.vehicle_id) LEFT JOIN public.maintenance_events r ON r.agency_id=s.agency_id AND r.schedule_id=s.id WHERE s.agency_id=p_agency_id AND s.kind='schedule'
 ), filtered AS (SELECT * FROM jobs WHERE (p_status='all' OR status=p_status) AND (q='' OR strpos(search_text,q)>0)),
 counts AS (SELECT count(*) n FROM filtered), clamped AS (SELECT n,least(p_page,greatest(1,ceil(n::numeric/25)::integer)) page FROM counts),
 page_rows AS (SELECT * FROM filtered ORDER BY created_at DESC,id LIMIT 25 OFFSET ((SELECT page FROM clamped)-1)*25),
 open_options AS (SELECT * FROM jobs WHERE resolution IS NULL AND (opt='' OR strpos(search_text,opt)>0) ORDER BY created_at DESC,id LIMIT 100),
 expense_options AS (SELECT f.id,f.amount_minor,f.memo,f.created_at FROM public.finance_entries f WHERE f.agency_id=p_agency_id AND f.kind='expense' AND (opt='' OR strpos(lower(f.memo),opt)>0) AND NOT EXISTS(SELECT 1 FROM public.maintenance_events m WHERE m.agency_id=p_agency_id AND m.expense_id=f.id) ORDER BY f.created_at DESC,f.id LIMIT 100),
 vehicle_options AS (SELECT id FROM public.vehicles WHERE agency_id=p_agency_id AND status<>'retired' AND (opt='' OR strpos(lower(concat_ws(' ',brand,model,plate_number)),opt)>0) ORDER BY plate_number,id LIMIT 100),
 costs AS (SELECT f.id,f.amount_minor,f.memo,f.created_at FROM public.finance_entries f WHERE f.agency_id=p_agency_id AND f.id IN(SELECT expense_id FROM page_rows WHERE expense_id IS NOT NULL))
 SELECT jsonb_build_object('agencyId',p_agency_id,'page',c.page,'count',c.n,
 'jobs',coalesce((SELECT jsonb_agg(jsonb_build_object('schedule',schedule,'resolution',resolution) ORDER BY created_at DESC,id) FROM page_rows),'[]'::jsonb),
 'open',coalesce((SELECT jsonb_agg(schedule ORDER BY created_at DESC,id) FROM open_options),'[]'::jsonb),
 'expenses',coalesce((SELECT jsonb_agg(to_jsonb(e) ORDER BY e.created_at DESC,e.id) FROM expense_options e),'[]'::jsonb),
 'costs',coalesce((SELECT jsonb_agg(to_jsonb(e)) FROM costs e),'[]'::jsonb),
 'vehicles',coalesce((SELECT jsonb_agg(jsonb_build_object('id',v.id,'brand',v.brand,'model',v.model,'plate_number',v.plate_number,'status',v.status,'odometer_km',v.odometer_km) ORDER BY v.plate_number,v.id) FROM public.vehicles v WHERE v.agency_id=p_agency_id AND (v.id IN(SELECT vehicle_id FROM page_rows) OR v.id IN(SELECT vehicle_id FROM open_options) OR v.id IN(SELECT id FROM vehicle_options))),'[]'::jsonb),
 'vehicleOptions',coalesce((SELECT jsonb_agg(id) FROM vehicle_options),'[]'::jsonb),
 'stats',jsonb_build_object('open',(SELECT count(*) FROM jobs WHERE resolution IS NULL),'due',(SELECT count(*) FROM jobs WHERE status IN ('due','overdue')),'maintenance',(SELECT count(*) FROM public.vehicles WHERE agency_id=p_agency_id AND status='maintenance'),'linked',(SELECT coalesce(sum(f.amount_minor),0) FROM public.finance_entries f JOIN public.maintenance_events m ON m.agency_id=f.agency_id AND m.expense_id=f.id AND m.kind='complete' WHERE f.agency_id=p_agency_id AND f.kind='expense'))) INTO result FROM clamped c;
 RETURN result;
END $fn$;
REVOKE ALL ON FUNCTION public.maintenance_workspace_page(uuid,integer,text,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.maintenance_workspace_page(uuid,integer,text,text,text) TO authenticated;