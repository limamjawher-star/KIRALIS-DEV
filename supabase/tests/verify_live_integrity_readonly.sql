-- Read-only aggregate checks; expected violations = 0 for each row.
WITH balances AS (
 SELECT agency_id,reservation_id,
 sum(CASE kind WHEN 'rental_payment' THEN amount_minor WHEN 'rental_refund' THEN -amount_minor ELSE 0 END) AS rental,
 sum(CASE kind WHEN 'deposit_received' THEN amount_minor WHEN 'deposit_refunded' THEN -amount_minor ELSE 0 END) AS deposit
 FROM public.finance_entries WHERE reservation_id IS NOT NULL GROUP BY agency_id,reservation_id
), checks AS (
 SELECT 'Reservation vehicle tenant mismatch' AS gate,count(*) AS violations FROM public.reservations r LEFT JOIN public.vehicles v ON (v.agency_id,v.id)=(r.agency_id,r.vehicle_id) WHERE v.id IS NULL
 UNION ALL SELECT 'Reservation customer tenant mismatch',count(*) FROM public.reservations r LEFT JOIN public.customers c ON (c.agency_id,c.id)=(r.agency_id,r.customer_id) WHERE c.id IS NULL
 UNION ALL SELECT 'Contract reservation tenant mismatch',count(*) FROM public.rental_contracts c LEFT JOIN public.reservations r ON (r.agency_id,r.id)=(c.agency_id,c.reservation_id) WHERE r.id IS NULL
 UNION ALL SELECT 'Handover reservation tenant mismatch',count(*) FROM public.vehicle_handover_inspections h LEFT JOIN public.reservations r ON (r.agency_id,r.id)=(h.agency_id,h.reservation_id) WHERE r.id IS NULL
 UNION ALL SELECT 'Driver customer tenant mismatch',count(*) FROM public.customer_drivers d LEFT JOIN public.customers c ON (c.agency_id,c.id)=(d.agency_id,d.customer_id) WHERE c.id IS NULL
 UNION ALL SELECT 'Seasonal rate vehicle tenant mismatch',count(*) FROM public.vehicle_seasonal_rates s LEFT JOIN public.vehicles v ON (v.agency_id,v.id)=(s.agency_id,s.vehicle_id) WHERE v.id IS NULL
 UNION ALL SELECT 'Maintenance vehicle tenant mismatch',count(*) FROM public.maintenance_events m LEFT JOIN public.vehicles v ON (v.agency_id,v.id)=(m.agency_id,m.vehicle_id) WHERE v.id IS NULL
 UNION ALL SELECT 'Finance reservation tenant mismatch',count(*) FROM public.finance_entries f LEFT JOIN public.reservations r ON (r.agency_id,r.id)=(f.agency_id,f.reservation_id) WHERE f.reservation_id IS NOT NULL AND r.id IS NULL
 UNION ALL SELECT 'Maintenance schedule tenant or vehicle mismatch',count(*) FROM public.maintenance_events m LEFT JOIN public.maintenance_events s ON (s.agency_id,s.id,s.vehicle_id)=(m.agency_id,m.schedule_id,m.vehicle_id) WHERE m.schedule_id IS NOT NULL AND s.id IS NULL
 UNION ALL SELECT 'Maintenance expense tenant mismatch',count(*) FROM public.maintenance_events m LEFT JOIN public.finance_entries f ON (f.agency_id,f.id)=(m.agency_id,m.expense_id) WHERE m.expense_id IS NOT NULL AND (f.id IS NULL OR f.kind<>'expense')
 UNION ALL SELECT 'Invalid reservation time window',count(*) FROM public.reservations WHERE return_at<=pickup_at
 UNION ALL SELECT 'Reservation total arithmetic',count(*) FROM public.reservations WHERE total_minor<>subtotal_minor+tax_minor-discount_minor
 UNION ALL SELECT 'Overlapping confirmed or active bookings',count(*) FROM public.reservations a JOIN public.reservations b ON a.agency_id=b.agency_id AND a.vehicle_id=b.vehicle_id AND a.id<b.id AND tstzrange(a.pickup_at,a.return_at,'[)') && tstzrange(b.pickup_at,b.return_at,'[)') WHERE a.status IN ('confirmed','active') AND b.status IN ('confirmed','active')
 UNION ALL SELECT 'Invalid net rental balance',count(*) FROM balances b JOIN public.reservations r ON (r.agency_id,r.id)=(b.agency_id,b.reservation_id) WHERE b.rental<0 OR b.rental>r.total_minor
 UNION ALL SELECT 'Invalid net deposit balance',count(*) FROM balances b JOIN public.reservations r ON (r.agency_id,r.id)=(b.agency_id,b.reservation_id) WHERE b.deposit<0 OR b.deposit>r.deposit_minor
 UNION ALL SELECT 'Invalid finance amount',count(*) FROM public.finance_entries WHERE amount_minor<=0
 UNION ALL SELECT 'Duplicate finance request key',count(*) FROM (SELECT agency_id,request_id FROM public.finance_entries GROUP BY 1,2 HAVING count(*)>1) d
 UNION ALL SELECT 'Duplicate maintenance request key',count(*) FROM (SELECT agency_id,request_id FROM public.maintenance_events GROUP BY 1,2 HAVING count(*)>1) d
 UNION ALL SELECT 'Agency missing subscription',count(*) FROM public.agencies a LEFT JOIN public.agency_subscriptions s ON s.agency_id=a.id WHERE s.agency_id IS NULL
 UNION ALL SELECT 'Invalid subscription date range',count(*) FROM public.agency_subscriptions WHERE trial_ends_at<=trial_started_at OR (paid_ends_at IS NOT NULL AND (paid_started_at IS NULL OR paid_ends_at<=paid_started_at))
) SELECT gate,violations FROM checks ORDER BY gate;
