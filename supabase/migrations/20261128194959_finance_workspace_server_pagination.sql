CREATE FUNCTION public.finance_workspace_page(p_agency_id uuid,p_page integer DEFAULT 1,p_kind text DEFAULT 'all',p_search text DEFAULT '',p_booking_search text DEFAULT '')
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path='' AS $fn$
DECLARE result jsonb; n bigint; page_no integer; q text:=lower(btrim(coalesce(p_search,''))); bq text:=lower(btrim(coalesce(p_booking_search,'')));
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_agency_role(p_agency_id,ARRAY['owner','manager']::public.agency_role[]) THEN RAISE EXCEPTION 'Finance access denied' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.agencies a WHERE a.id=p_agency_id AND a.currency_code='TND') THEN RAISE EXCEPTION 'TND agency required' USING ERRCODE='22023'; END IF;
 IF p_page IS NULL OR p_page NOT BETWEEN 1 AND 1000000 OR p_kind IS NULL OR p_kind NOT IN ('all','rental_payment','rental_refund','deposit_received','deposit_refunded','expense') OR char_length(q)>100 OR char_length(bq)>100 THEN RAISE EXCEPTION 'Invalid finance filters' USING ERRCODE='22023'; END IF;
 WITH ledger AS (
 SELECT f.id,f.agency_id,f.reservation_id,f.request_id,f.kind,f.amount_minor,f.currency_code,f.method,f.memo,f.created_at,
 r.reference_code FROM public.finance_entries f LEFT JOIN public.reservations r ON r.agency_id=f.agency_id AND r.id=f.reservation_id
 WHERE f.agency_id=p_agency_id AND (p_kind='all' OR f.kind=p_kind)
 AND (q='' OR strpos(lower(concat_ws(' ',f.memo,r.reference_code,f.kind,f.method)),q)>0)
 ) SELECT count(*) INTO n FROM ledger;
 page_no:=least(p_page,greatest(1,ceil(n::numeric/25)::integer));
 WITH balances AS (
 SELECT reservation_id,
 coalesce(sum(CASE kind WHEN 'rental_payment' THEN amount_minor WHEN 'rental_refund' THEN -amount_minor ELSE 0 END),0) rental,
 coalesce(sum(CASE kind WHEN 'deposit_received' THEN amount_minor WHEN 'deposit_refunded' THEN -amount_minor ELSE 0 END),0) deposit
 FROM public.finance_entries WHERE agency_id=p_agency_id AND reservation_id IS NOT NULL GROUP BY reservation_id
 ), totals AS (
 SELECT coalesce(sum(CASE kind WHEN 'rental_payment' THEN amount_minor WHEN 'rental_refund' THEN -amount_minor ELSE 0 END),0) rental,
 coalesce(sum(CASE kind WHEN 'deposit_received' THEN amount_minor WHEN 'deposit_refunded' THEN -amount_minor ELSE 0 END),0) deposit,
 coalesce(sum(amount_minor) FILTER(WHERE kind='expense'),0) expenses
 FROM public.finance_entries WHERE agency_id=p_agency_id
 ), outstanding AS (
 SELECT coalesce(sum(greatest(0,r.total_minor-coalesce(b.rental,0))),0) amount
 FROM public.reservations r LEFT JOIN balances b ON b.reservation_id=r.id
 WHERE r.agency_id=p_agency_id AND r.currency_code='TND' AND r.status IN ('confirmed','active','completed')
 ), page_rows AS (
 SELECT f.id,f.agency_id,f.reservation_id,f.request_id,f.kind,f.amount_minor,f.currency_code,f.method,f.memo,f.created_at,r.reference_code
 FROM public.finance_entries f LEFT JOIN public.reservations r ON r.agency_id=f.agency_id AND r.id=f.reservation_id
 WHERE f.agency_id=p_agency_id AND (p_kind='all' OR f.kind=p_kind)
 AND (q='' OR strpos(lower(concat_ws(' ',f.memo,r.reference_code,f.kind,f.method)),q)>0)
 ORDER BY f.created_at DESC,f.id LIMIT 25 OFFSET ((page_no-1)*25)
 ), booking_options AS (
 SELECT r.id,r.reference_code,r.status,r.total_minor,r.deposit_minor,r.currency_code,
 coalesce(b.rental,0) rental_paid,coalesce(b.deposit,0) deposit_held
 FROM public.reservations r LEFT JOIN balances b ON b.reservation_id=r.id
 WHERE r.agency_id=p_agency_id AND r.currency_code='TND'
 AND (bq='' OR strpos(lower(r.reference_code),bq)>0)
 ORDER BY r.pickup_at DESC,r.id LIMIT 100
 )
 SELECT jsonb_build_object('agencyId',p_agency_id,'page',page_no,'count',n,
 'entries',coalesce((SELECT jsonb_agg(to_jsonb(e) ORDER BY e.created_at DESC,e.id) FROM page_rows e),'[]'::jsonb),
 'bookings',coalesce((SELECT jsonb_agg(to_jsonb(b)) FROM booking_options b),'[]'::jsonb),
 'totals',jsonb_build_object('rental',t.rental,'deposit',t.deposit,'expenses',t.expenses,'outstanding',o.amount,'netCash',t.rental+t.deposit-t.expenses))
 INTO result FROM totals t CROSS JOIN outstanding o;
 RETURN result;
END $fn$;
REVOKE ALL ON FUNCTION public.finance_workspace_page(uuid,integer,text,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.finance_workspace_page(uuid,integer,text,text,text) TO authenticated;
