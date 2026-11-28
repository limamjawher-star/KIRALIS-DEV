CREATE FUNCTION public.operational_report_page(p_agency_id uuid,p_start date,p_end date,p_page integer DEFAULT 1,p_search text DEFAULT '',p_sort text DEFAULT 'days')
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path='' AS $fn$
DECLARE tz text; currency text; financial boolean; money_ready boolean; q text:=lower(btrim(coalesce(p_search,''))); result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_active_agency_member(p_agency_id) THEN RAISE EXCEPTION 'Agency access denied' USING ERRCODE='42501'; END IF;
 IF p_start IS NULL OR p_end IS NULL OR p_end-p_start NOT BETWEEN 1 AND 366 OR p_start<'1900-01-01'::date OR p_end>'2201-01-01'::date OR p_page IS NULL OR p_page NOT BETWEEN 1 AND 1000000 OR char_length(q)>120 OR p_sort IS NULL OR p_sort NOT IN ('days','name','rental') THEN RAISE EXCEPTION 'Invalid report filters' USING ERRCODE='22023'; END IF;
 SELECT timezone,currency_code INTO STRICT tz,currency FROM public.agencies WHERE id=p_agency_id;
 money_ready:=currency='TND' AND NOT EXISTS(SELECT 1 FROM public.reservations WHERE agency_id=p_agency_id AND currency_code<>'TND');
 financial:=money_ready AND public.has_agency_role(p_agency_id,ARRAY['owner','manager']::public.agency_role[]);
 IF financial THEN financial:=NOT EXISTS(SELECT 1 FROM public.finance_entries WHERE agency_id=p_agency_id AND currency_code<>'TND'); END IF;
 WITH selected AS MATERIALIZED (
 SELECT r.id,r.reference_code,r.vehicle_id,r.status,r.pickup_at,r.return_at,r.total_minor,r.currency_code,((r.return_at AT TIME ZONE tz)::date-(r.pickup_at AT TIME ZONE tz)::date) rental_days
 FROM public.reservations r WHERE r.agency_id=p_agency_id AND r.pickup_at >= (p_start::timestamp AT TIME ZONE tz) AND r.pickup_at < (p_end::timestamp AT TIME ZONE tz)
 ), counts AS (SELECT count(*) total,count(*) FILTER(WHERE status IN ('confirmed','active','completed') AND rental_days>0) committed,coalesce(sum(total_minor) FILTER(WHERE status IN ('confirmed','active','completed') AND rental_days>0),0) booked_value,coalesce(sum(rental_days) FILTER(WHERE status IN ('confirmed','active','completed') AND rental_days>0),0) booked_days,
 jsonb_build_object('draft',count(*) FILTER(WHERE status='draft'),'pending',count(*) FILTER(WHERE status='pending'),'confirmed',count(*) FILTER(WHERE status='confirmed'),'active',count(*) FILTER(WHERE status='active'),'completed',count(*) FILTER(WHERE status='completed'),'cancelled',count(*) FILTER(WHERE status='cancelled')) statuses FROM selected),
 clipped AS (SELECT r.vehicle_id,greatest(p_start,(r.pickup_at AT TIME ZONE tz)::date) first_day,least(p_end,greatest((r.return_at AT TIME ZONE tz)::date,(r.pickup_at AT TIME ZONE tz)::date+1)) last_day FROM public.reservations r WHERE r.agency_id=p_agency_id AND r.status IN ('confirmed','active','completed') AND r.return_at>r.pickup_at AND r.pickup_at<(p_end::timestamp AT TIME ZONE tz) AND r.return_at>=(p_start::timestamp AT TIME ZONE tz)),
 merged AS (SELECT vehicle_id,range_agg(daterange(first_day,last_day,'[)')) days_range FROM clipped WHERE last_day>first_day GROUP BY vehicle_id),
 coverage AS (SELECT m.vehicle_id,sum(upper(d)-lower(d)) days FROM merged m CROSS JOIN LATERAL unnest(m.days_range) d GROUP BY m.vehicle_id),
 ledger AS MATERIALIZED (SELECT id,reservation_id,kind,amount_minor FROM public.finance_entries WHERE financial AND agency_id=p_agency_id AND created_at >= (p_start::timestamp AT TIME ZONE tz) AND created_at < (p_end::timestamp AT TIME ZONE tz)),
 receipts AS (SELECT r.vehicle_id,sum(CASE l.kind WHEN 'rental_payment' THEN l.amount_minor WHEN 'rental_refund' THEN -l.amount_minor ELSE 0 END) rental FROM ledger l JOIN public.reservations r ON (r.agency_id,r.id)=(p_agency_id,l.reservation_id) WHERE l.kind IN ('rental_payment','rental_refund') GROUP BY r.vehicle_id),
 costs AS (SELECT m.vehicle_id,sum(l.amount_minor) maintenance FROM ledger l JOIN public.maintenance_events m ON m.agency_id=p_agency_id AND m.expense_id=l.id AND m.kind='complete' WHERE l.kind='expense' GROUP BY m.vehicle_id),
 fleet AS MATERIALIZED (SELECT v.id,v.brand,v.model,v.plate_number,v.status,coalesce(c.days,0) days,CASE WHEN v.status='retired' THEN NULL ELSE coalesce(c.days,0)::numeric*100/(p_end-p_start) END coverage,
 CASE WHEN financial THEN coalesce(r.rental,0) ELSE NULL END rental,CASE WHEN financial THEN coalesce(m.maintenance,0) ELSE NULL END maintenance
 FROM public.vehicles v LEFT JOIN coverage c ON c.vehicle_id=v.id LEFT JOIN receipts r ON r.vehicle_id=v.id LEFT JOIN costs m ON m.vehicle_id=v.id WHERE v.agency_id=p_agency_id),
 filtered AS (SELECT * FROM fleet WHERE q='' OR strpos(lower(concat_ws(' ',brand,model,plate_number)),q)>0),
 row_count AS (SELECT count(*) n FROM filtered), pages AS (SELECT n,least(p_page,greatest(1,ceil(n::numeric/25)::integer)) page FROM row_count),
 ranked AS (SELECT f.*,row_number() OVER(ORDER BY CASE WHEN p_sort='rental' AND financial THEN rental END DESC,CASE WHEN p_sort='days' OR (p_sort='rental' AND NOT financial) THEN days END DESC,plate_number,id) rank_no FROM filtered f),
 page_rows AS (SELECT * FROM ranked WHERE rank_no>((SELECT page FROM pages)-1)*25 AND rank_no<=(SELECT page FROM pages)*25),
 recent AS (SELECT s.id,s.reference_code,s.status,s.pickup_at,CASE WHEN money_ready THEN s.total_minor ELSE NULL END total_minor,concat_ws(' ',v.brand,v.model,'·',v.plate_number) vehicle FROM selected s JOIN public.vehicles v ON v.agency_id=p_agency_id AND v.id=s.vehicle_id ORDER BY s.pickup_at DESC,s.id LIMIT 8)
 SELECT jsonb_build_object('agencyId',p_agency_id,'start',p_start,'end',p_end,'moneyReady',money_ready,'financial',financial,'bookingCount',c.total,'committed',c.committed,'bookedValue',CASE WHEN money_ready THEN c.booked_value ELSE NULL END,'bookedDays',c.booked_days,'statuses',c.statuses,'activeFleet',(SELECT count(*) FROM fleet WHERE status<>'retired'),'utilization',(SELECT avg(coverage) FROM fleet),'recent',coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY r.pickup_at DESC,r.id) FROM recent r),'[]'::jsonb),'page',pg.page,'count',pg.n,'vehicles',coalesce((SELECT jsonb_agg(to_jsonb(r)-'rank_no' ORDER BY rank_no) FROM page_rows r),'[]'::jsonb)) INTO result FROM counts c CROSS JOIN pages pg;
 RETURN result;
END $fn$;
REVOKE ALL ON FUNCTION public.operational_report_page(uuid,date,date,integer,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.operational_report_page(uuid,date,date,integer,text,text) TO authenticated;