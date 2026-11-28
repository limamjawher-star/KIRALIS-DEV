CREATE FUNCTION public.operational_history_page(p_agency_id uuid,p_module text,p_page integer DEFAULT 1,p_search text DEFAULT '',p_status text DEFAULT 'all')
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path='' AS $fn$
DECLARE q text:=lower(btrim(coalesce(p_search,''))); result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_active_agency_member(p_agency_id) THEN RAISE EXCEPTION 'Agency access denied' USING ERRCODE='42501'; END IF;
 IF p_module IS NULL OR p_module NOT IN ('fleet','reservations','contracts','maintenance') OR p_page IS NULL OR p_page NOT BETWEEN 1 AND 1000000 OR char_length(q)>120 OR p_status IS NULL OR char_length(p_status)>32 THEN RAISE EXCEPTION 'Invalid history filters' USING ERRCODE='22023'; END IF;
 IF p_module='maintenance' AND NOT public.has_agency_role(p_agency_id,ARRAY['owner','manager']::public.agency_role[]) THEN RAISE EXCEPTION 'Maintenance access denied' USING ERRCODE='42501'; END IF;
 WITH items AS (
 SELECT v.id,v.plate_number reference,concat_ws(' ',v.brand,v.model) title,v.status::text status,v.created_at event_at,v.id related_id,concat_ws(' ',v.plate_number,v.brand,v.model,v.category,v.status) search_text
 FROM public.vehicles v WHERE p_module='fleet' AND v.agency_id=p_agency_id
 UNION ALL
 SELECT r.id,r.reference_code,concat_ws(' ',v.brand,v.model,v.plate_number,'·',coalesce(c.company_name,c.full_name)),r.status::text,r.pickup_at,r.id,concat_ws(' ',r.reference_code,v.brand,v.model,v.plate_number,c.full_name,c.company_name)
 FROM public.reservations r JOIN public.vehicles v ON (v.agency_id,v.id)=(r.agency_id,r.vehicle_id) JOIN public.customers c ON (c.agency_id,c.id)=(r.agency_id,r.customer_id)
 WHERE p_module='reservations' AND r.agency_id=p_agency_id
 UNION ALL
 SELECT k.id,k.contract_number,concat_ws(' ',r.reference_code,'·',v.brand,v.model,v.plate_number,'·',coalesce(c.company_name,c.full_name)),k.status::text,k.created_at,r.id,concat_ws(' ',k.contract_number,r.reference_code,v.brand,v.model,v.plate_number,c.full_name,c.company_name)
 FROM public.rental_contracts k JOIN public.reservations r ON (r.agency_id,r.id)=(k.agency_id,k.reservation_id) JOIN public.vehicles v ON (v.agency_id,v.id)=(r.agency_id,r.vehicle_id) JOIN public.customers c ON (c.agency_id,c.id)=(r.agency_id,r.customer_id)
 WHERE p_module='contracts' AND k.agency_id=p_agency_id
 UNION ALL
 SELECT m.id,v.plate_number,concat_ws(' ',m.title,'·',v.brand,v.model),CASE WHEN resolution.kind='complete' THEN 'completed' WHEN resolution.kind='cancel' THEN 'cancelled' ELSE 'open' END,m.created_at,m.id,concat_ws(' ',m.title,v.plate_number,v.brand,v.model,m.provider,resolution.provider)
 FROM public.maintenance_events m JOIN public.vehicles v ON (v.agency_id,v.id)=(m.agency_id,m.vehicle_id)
 LEFT JOIN public.maintenance_events resolution ON resolution.agency_id=m.agency_id AND resolution.schedule_id=m.id
 WHERE p_module='maintenance' AND m.agency_id=p_agency_id AND m.kind='schedule'
 ), filtered AS MATERIALIZED (
 SELECT id,reference,title,status,event_at,related_id FROM items WHERE (p_status='all' OR status=p_status) AND (q='' OR NOT EXISTS(SELECT 1 FROM regexp_split_to_table(q,'[[:space:]]+') term WHERE strpos(lower(search_text),term)=0))
 ), counts AS (SELECT count(*) n FROM filtered), clamped AS (SELECT n,least(p_page,greatest(1,ceil(n::numeric/25)::integer)) page FROM counts), page_rows AS (
 SELECT f.* FROM filtered f ORDER BY event_at DESC,id LIMIT 25 OFFSET ((SELECT page FROM clamped)-1)*25
 )
 SELECT jsonb_build_object('agencyId',p_agency_id,'module',p_module,'page',c.page,'count',c.n,'rows',coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY r.event_at DESC,r.id) FROM page_rows r),'[]'::jsonb)) INTO result FROM clamped c;
 RETURN result;
END $fn$;
REVOKE ALL ON FUNCTION public.operational_history_page(uuid,text,integer,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.operational_history_page(uuid,text,integer,text,text) TO authenticated;

CREATE FUNCTION public.calendar_window(p_agency_id uuid,p_start date,p_end date,p_vehicle_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path='' AS $fn$
DECLARE tz text; result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_active_agency_member(p_agency_id) THEN RAISE EXCEPTION 'Agency access denied' USING ERRCODE='42501'; END IF;
 IF p_start IS NULL OR p_end IS NULL OR p_end-p_start NOT BETWEEN 1 AND 42 OR p_start<'1900-01-01'::date OR p_end>'2200-01-01'::date THEN RAISE EXCEPTION 'Invalid calendar dates' USING ERRCODE='22023'; END IF;
 SELECT timezone INTO STRICT tz FROM public.agencies WHERE id=p_agency_id;
 IF p_vehicle_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.vehicles WHERE agency_id=p_agency_id AND id=p_vehicle_id) THEN RAISE EXCEPTION 'Vehicle access denied' USING ERRCODE='42501'; END IF;
 WITH selected AS MATERIALIZED (
 SELECT r.id,r.agency_id,r.reference_code,r.vehicle_id,r.customer_id,r.status,r.pickup_at,r.return_at,r.currency_code,r.total_minor,r.deposit_minor
 FROM public.reservations r WHERE r.agency_id=p_agency_id AND r.status<>'cancelled' AND (p_vehicle_id IS NULL OR r.vehicle_id=p_vehicle_id)
 AND r.pickup_at<(p_end::timestamp AT TIME ZONE tz) AND r.return_at>=(p_start::timestamp AT TIME ZONE tz)
 ), bounded AS (SELECT * FROM selected ORDER BY pickup_at,id LIMIT 2000),
 vehicle_choices AS (SELECT id,brand,model,plate_number FROM public.vehicles WHERE agency_id=p_agency_id ORDER BY plate_number,id LIMIT 200)
 SELECT jsonb_build_object('agencyId',p_agency_id,'count',(SELECT count(*) FROM selected),'reservations',coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY r.pickup_at,r.id) FROM bounded r),'[]'::jsonb),
 'vehicles',coalesce((SELECT jsonb_agg(jsonb_build_object('id',v.id,'brand',v.brand,'model',v.model,'plate_number',v.plate_number) ORDER BY v.plate_number,v.id) FROM public.vehicles v WHERE v.agency_id=p_agency_id AND (v.id IN(SELECT id FROM vehicle_choices) OR v.id IN(SELECT vehicle_id FROM bounded) OR v.id=p_vehicle_id)),'[]'::jsonb),
 'customers',coalesce((SELECT jsonb_agg(jsonb_build_object('id',c.id,'customer_type',c.customer_type,'company_name',c.company_name,'full_name',c.full_name)) FROM public.customers c WHERE c.agency_id=p_agency_id AND c.id IN(SELECT customer_id FROM bounded)),'[]'::jsonb)) INTO result;
 RETURN result;
END $fn$;
REVOKE ALL ON FUNCTION public.calendar_window(uuid,date,date,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.calendar_window(uuid,date,date,uuid) TO authenticated;

CREATE FUNCTION public.financial_report_summary(p_agency_id uuid,p_start date,p_end date)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path='' AS $fn$
DECLARE tz text; result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_agency_role(p_agency_id,ARRAY['owner','manager']::public.agency_role[]) THEN RAISE EXCEPTION 'Finance access denied' USING ERRCODE='42501'; END IF;
 IF p_start IS NULL OR p_end IS NULL OR p_end-p_start NOT BETWEEN 1 AND 366 THEN RAISE EXCEPTION 'Invalid report dates' USING ERRCODE='22023'; END IF;
 SELECT timezone INTO STRICT tz FROM public.agencies WHERE id=p_agency_id AND currency_code='TND';
 IF EXISTS(SELECT 1 FROM public.reservations WHERE agency_id=p_agency_id AND currency_code<>'TND') OR EXISTS(SELECT 1 FROM public.finance_entries WHERE agency_id=p_agency_id AND currency_code<>'TND') THEN RAISE EXCEPTION 'Mixed currency history' USING ERRCODE='22023'; END IF;
 WITH period AS MATERIALIZED (
 SELECT f.id,f.reservation_id,f.kind,f.amount_minor,(f.created_at AT TIME ZONE tz)::date recorded_day FROM public.finance_entries f WHERE f.agency_id=p_agency_id AND f.created_at >= (p_start::timestamp AT TIME ZONE tz) AND f.created_at < (p_end::timestamp AT TIME ZONE tz)
 ), flows AS (
 SELECT coalesce(sum(CASE kind WHEN 'rental_payment' THEN amount_minor WHEN 'rental_refund' THEN -amount_minor ELSE 0 END),0) rental,
 coalesce(sum(CASE kind WHEN 'deposit_received' THEN amount_minor WHEN 'deposit_refunded' THEN -amount_minor ELSE 0 END),0) deposits,
 coalesce(sum(amount_minor) FILTER(WHERE kind='expense'),0) expenses FROM period
 ), balances AS (
 SELECT reservation_id,coalesce(sum(CASE kind WHEN 'rental_payment' THEN amount_minor WHEN 'rental_refund' THEN -amount_minor ELSE 0 END),0) rental,coalesce(sum(CASE kind WHEN 'deposit_received' THEN amount_minor WHEN 'deposit_refunded' THEN -amount_minor ELSE 0 END),0) deposits FROM public.finance_entries WHERE agency_id=p_agency_id GROUP BY reservation_id
 ), current_bal AS (
 SELECT coalesce(sum(greatest(0,r.total_minor-coalesce(b.rental,0))),0) outstanding FROM public.reservations r LEFT JOIN balances b ON b.reservation_id=r.id WHERE r.agency_id=p_agency_id AND r.status IN ('confirmed','active','completed')
 ), linked AS (
 SELECT coalesce(sum(f.amount_minor),0) amount FROM period f JOIN public.maintenance_events m ON m.agency_id=p_agency_id AND m.expense_id=f.id AND m.kind='complete' WHERE f.kind='expense'
 ), monthly AS (
 SELECT to_char(recorded_day,'YYYY-MM') AS month_key,coalesce(sum(CASE kind WHEN 'rental_payment' THEN amount_minor WHEN 'rental_refund' THEN -amount_minor ELSE 0 END),0) rental,coalesce(sum(amount_minor) FILTER(WHERE kind='expense'),0) expenses FROM period GROUP BY 1
 ), trend AS (
 SELECT to_char(d,'YYYY-MM') AS month_key,coalesce(m.rental,0) rental,coalesce(m.expenses,0) expenses FROM generate_series(date_trunc('month',p_start::timestamp),date_trunc('month',(p_end-1)::timestamp),interval '1 month') d LEFT JOIN monthly m ON m.month_key=to_char(d,'YYYY-MM')
 ), booking_period AS (
 SELECT count(*) all_count,count(*) FILTER(WHERE status IN ('confirmed','active','completed')) committed_count,coalesce(sum(total_minor) FILTER(WHERE status IN ('confirmed','active','completed')),0) booked_value FROM public.reservations WHERE agency_id=p_agency_id AND pickup_at >= (p_start::timestamp AT TIME ZONE tz) AND pickup_at < (p_end::timestamp AT TIME ZONE tz)
 )
 SELECT jsonb_build_object('agencyId',p_agency_id,'start',p_start,'end',p_end,'rental',f.rental,'deposits',f.deposits,'expenses',f.expenses,'netCash',f.rental+f.deposits-f.expenses,'depositHeld',(SELECT coalesce(sum(deposits),0) FROM balances),'outstanding',b.outstanding,'linkedMaintenance',l.amount,'bookingCount',bp.all_count,'committedCount',bp.committed_count,'bookedValue',bp.booked_value,'trend',(SELECT jsonb_agg(jsonb_build_object('month',t.month_key,'rental',t.rental,'expenses',t.expenses) ORDER BY t.month_key) FROM trend t)) INTO result FROM flows f CROSS JOIN current_bal b CROSS JOIN linked l CROSS JOIN booking_period bp;
 RETURN result;
END $fn$;
REVOKE ALL ON FUNCTION public.financial_report_summary(uuid,date,date) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.financial_report_summary(uuid,date,date) TO authenticated;
