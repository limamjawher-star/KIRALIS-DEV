CREATE FUNCTION public.dashboard_analytics_page(p_agency_id uuid,p_range text DEFAULT '30d',p_vehicle_id uuid DEFAULT NULL,p_sort text DEFAULT 'bookings',p_page integer DEFAULT 1)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path='' AS $fn$
DECLARE tz text; currency text; today date; days integer; bucket integer; start_day date; prev_day date; heat_day date; result jsonb; focus uuid:=p_vehicle_id; page_no integer; fleet_count bigint;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_active_agency_member(p_agency_id) THEN RAISE EXCEPTION 'Agency access denied' USING ERRCODE='42501'; END IF;
 IF p_range IS NULL OR p_range NOT IN ('7d','30d','90d','12m') OR p_sort IS NULL OR p_sort NOT IN ('bookings','bookedValue','rentalDays') OR p_page IS NULL OR p_page NOT BETWEEN 1 AND 1000000 THEN RAISE EXCEPTION 'Invalid dashboard filters' USING ERRCODE='22023'; END IF;
 SELECT a.timezone,a.currency_code INTO STRICT tz,currency FROM public.agencies a WHERE a.id=p_agency_id;
 IF focus IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.vehicles WHERE agency_id=p_agency_id AND id=focus) THEN RAISE EXCEPTION 'Vehicle access denied' USING ERRCODE='42501'; END IF;
 today:=(now() AT TIME ZONE tz)::date;
 days:=CASE p_range WHEN '7d' THEN 7 WHEN '30d' THEN 30 WHEN '90d' THEN 90 ELSE 364 END;
 bucket:=CASE p_range WHEN '90d' THEN 3 WHEN '12m' THEN 7 ELSE 1 END;
 start_day:=today-days+1; prev_day:=start_day-days; heat_day:=today-181;
 SELECT count(*) INTO fleet_count FROM public.vehicles WHERE agency_id=p_agency_id;
 page_no:=least(p_page,greatest(1,ceil(fleet_count::numeric/25)::integer));
 WITH relevant AS MATERIALIZED (
 SELECT r.id,r.reference_code,r.vehicle_id,r.status,r.pickup_at,r.return_at,r.total_minor,r.currency_code,
 (r.pickup_at AT TIME ZONE tz)::date pickup_day,(r.return_at AT TIME ZONE tz)::date return_day
 FROM public.reservations r WHERE r.agency_id=p_agency_id AND r.pickup_at >= (least(prev_day,heat_day)::timestamp AT TIME ZONE tz) AND r.pickup_at < ((today+1)::timestamp AT TIME ZONE tz)
 ), valid AS MATERIALIZED (
 SELECT *,CASE WHEN status IN ('confirmed','active','completed') THEN total_minor ELSE 0 END booked_value,
 CASE WHEN status IN ('confirmed','active','completed') AND return_day-pickup_day BETWEEN 1 AND 3650 THEN return_day-pickup_day ELSE 0 END rental_days
 FROM relevant WHERE return_day>pickup_day
 ), focused AS MATERIALIZED (
 SELECT * FROM valid WHERE focus IS NULL OR vehicle_id=focus
 ), daily AS (
 SELECT pickup_day,count(*) FILTER(WHERE status<>'cancelled') bookings,coalesce(sum(booked_value),0) booked_value,coalesce(sum(rental_days),0) rental_days
 FROM focused GROUP BY pickup_day
 ), buckets AS (
 SELECT i, start_day+i*bucket label, 
 coalesce((SELECT sum(bookings) FROM daily WHERE pickup_day>=start_day+i*bucket AND pickup_day<least(today+1,start_day+(i+1)*bucket)),0) cb,
 coalesce((SELECT sum(booked_value) FROM daily WHERE pickup_day>=start_day+i*bucket AND pickup_day<least(today+1,start_day+(i+1)*bucket)),0) cv,
 coalesce((SELECT sum(rental_days) FROM daily WHERE pickup_day>=start_day+i*bucket AND pickup_day<least(today+1,start_day+(i+1)*bucket)),0) cd,
 coalesce((SELECT sum(bookings) FROM daily WHERE pickup_day>=prev_day+i*bucket AND pickup_day<least(start_day,prev_day+(i+1)*bucket)),0) pb,
 coalesce((SELECT sum(booked_value) FROM daily WHERE pickup_day>=prev_day+i*bucket AND pickup_day<least(start_day,prev_day+(i+1)*bucket)),0) pv,
 coalesce((SELECT sum(rental_days) FROM daily WHERE pickup_day>=prev_day+i*bucket AND pickup_day<least(start_day,prev_day+(i+1)*bucket)),0) pd
 FROM generate_series(0,(days-1)/bucket) g(i)
 ), trend AS (
 SELECT jsonb_agg(label ORDER BY i) labels,
 jsonb_build_object('bookings',jsonb_agg(cb ORDER BY i),'bookedValue',jsonb_agg(cv ORDER BY i),'rentalDays',jsonb_agg(cd ORDER BY i)) current,
 jsonb_build_object('bookings',jsonb_agg(pb ORDER BY i),'bookedValue',jsonb_agg(pv ORDER BY i),'rentalDays',jsonb_agg(pd ORDER BY i)) previous,
 jsonb_build_object('bookings',sum(cb),'bookedValue',sum(cv),'rentalDays',sum(cd)) totals,
 jsonb_build_object('bookings',sum(pb),'bookedValue',sum(pv),'rentalDays',sum(pd)) previous_totals FROM buckets
 ), fleet AS (
 SELECT jsonb_build_object('available',count(*) FILTER(WHERE status='available'),'rented',count(*) FILTER(WHERE status='rented'),'maintenance',count(*) FILTER(WHERE status='maintenance'),'retired',count(*) FILTER(WHERE status='retired')) statuses FROM public.vehicles WHERE agency_id=p_agency_id
 ), status_counts AS (
 SELECT jsonb_build_object('draft',count(*) FILTER(WHERE status='draft'),'pending',count(*) FILTER(WHERE status='pending'),'confirmed',count(*) FILTER(WHERE status='confirmed'),'active',count(*) FILTER(WHERE status='active'),'completed',count(*) FILTER(WHERE status='completed'),'cancelled',count(*) FILTER(WHERE status='cancelled')) statuses FROM focused WHERE pickup_day>=start_day
 ), per_vehicle AS (
 SELECT vehicle_id,count(*) FILTER(WHERE status<>'cancelled') bookings,coalesce(sum(booked_value),0) booked_value,coalesce(sum(rental_days),0) rental_days FROM valid WHERE pickup_day>=start_day GROUP BY vehicle_id
 ), perf AS (
 SELECT v.id,v.brand,v.model,v.plate_number,v.status,coalesce(b.bookings,0) bookings,coalesce(b.booked_value,0) booked_value,coalesce(b.rental_days,0) rental_days FROM public.vehicles v LEFT JOIN per_vehicle b ON b.vehicle_id=v.id WHERE v.agency_id=p_agency_id
 ORDER BY CASE p_sort WHEN 'bookings' THEN coalesce(b.bookings,0) WHEN 'bookedValue' THEN coalesce(b.booked_value,0) ELSE coalesce(b.rental_days,0) END DESC,v.plate_number,v.id LIMIT 25 OFFSET ((page_no-1)*25)
 ), upcoming AS (
 SELECT r.id,r.reference_code,r.vehicle_id,r.status,r.pickup_at,r.return_at,r.total_minor,r.currency_code FROM public.reservations r WHERE r.agency_id=p_agency_id AND (focus IS NULL OR r.vehicle_id=focus) AND r.status IN ('pending','confirmed') AND r.pickup_at >= (today::timestamp AT TIME ZONE tz) AND (r.return_at AT TIME ZONE tz)::date>(r.pickup_at AT TIME ZONE tz)::date ORDER BY r.pickup_at,r.id LIMIT 6
 ), recent AS (
 SELECT id,reference_code,vehicle_id,status,pickup_at,return_at,total_minor,currency_code FROM focused WHERE pickup_day>=start_day ORDER BY pickup_at DESC,id LIMIT 7
 ), heat AS (
 SELECT jsonb_agg(jsonb_build_object('date',heat_day+i,'count',coalesce(d.bookings,0)) ORDER BY i) data FROM generate_series(0,181) g(i) LEFT JOIN daily d ON d.pickup_day=heat_day+i
 )
 SELECT jsonb_build_object('agencyId',p_agency_id,'page',page_no,'fleetCount',fleet_count,'range',p_range,'focused',focus,
 'moneyReady',currency='TND' AND NOT EXISTS(SELECT 1 FROM public.reservations WHERE agency_id=p_agency_id AND currency_code<>'TND'),
 'demo',EXISTS(SELECT 1 FROM public.vehicles WHERE agency_id=p_agency_id AND plate_number LIKE 'DEMO-%') OR EXISTS(SELECT 1 FROM public.reservations WHERE agency_id=p_agency_id AND reference_code LIKE 'DEMO-%'),
 'stats',jsonb_build_object('vehicleCount',fleet_count,'customerCount',(SELECT count(*) FROM public.customers WHERE agency_id=p_agency_id),'reservationCount',(SELECT count(*) FROM public.reservations WHERE agency_id=p_agency_id),'activeRentalCount',(SELECT count(*) FROM public.reservations WHERE agency_id=p_agency_id AND status='active')),
 'focusVehicle',(SELECT jsonb_build_object('id',id,'brand',brand,'model',model,'plate_number',plate_number,'status',status) FROM public.vehicles WHERE agency_id=p_agency_id AND id=focus),
 'upcomingVehicles',coalesce((SELECT jsonb_agg(jsonb_build_object('id',v.id,'brand',v.brand,'model',v.model,'plate_number',v.plate_number,'status',v.status)) FROM public.vehicles v WHERE v.agency_id=p_agency_id AND v.id IN(SELECT vehicle_id FROM upcoming)),'[]'::jsonb),
 'analysis',jsonb_build_object('startDate',start_day,'endDate',today,'days',days,'bucketDays',bucket,'labels',trend.labels,'current',trend.current,'previous',trend.previous,'totals',trend.totals,'previousTotals',trend.previous_totals,'statusCounts',status_counts.statuses,'fleetStatuses',fleet.statuses,
 'performance',coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'vehicle',jsonb_build_object('id',id,'brand',brand,'model',model,'plate_number',plate_number,'status',status),'bookings',bookings,'bookedValue',booked_value,'rentalDays',rental_days) ORDER BY CASE p_sort WHEN 'bookings' THEN bookings WHEN 'bookedValue' THEN booked_value ELSE rental_days END DESC,plate_number,id) FROM perf),'[]'::jsonb),
 'upcoming',coalesce((SELECT jsonb_agg(to_jsonb(u) ORDER BY u.pickup_at,u.id) FROM upcoming u),'[]'::jsonb),
 'recent',coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY r.pickup_at DESC,r.id) FROM recent r),'[]'::jsonb),'heatmap',heat.data))
 INTO result FROM trend CROSS JOIN fleet CROSS JOIN status_counts CROSS JOIN heat;
 RETURN result;
END $fn$;
REVOKE ALL ON FUNCTION public.dashboard_analytics_page(uuid,text,uuid,text,integer) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.dashboard_analytics_page(uuid,text,uuid,text,integer) TO authenticated;