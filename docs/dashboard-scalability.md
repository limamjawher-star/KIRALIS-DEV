# Dashboard scalability

Live additive migration 20261128201734 installs a read-only SECURITY INVOKER RPC. It validates agency membership, bounded range, vehicle ownership, sort and page; RLS remains intact. Date-bounded booking calculations, previous-period comparison, 182-day heatmap, exact inventory counts, 25 vehicle performance rows per page and six upcoming bookings are computed in PostgreSQL. The application uses URL filters and renders no incomplete figures on errors. Mixed-currency booked amounts are suppressed; demo warning searches full agency history. No data or existing permissions modified.

Verified live under simulated authenticated owner: exact 30-day count and fleet size, all four chart dimensions, focused vehicle and page clamp. Outsider denied, anonymous execute denied. This is not an authenticated browser or large-volume load test. Offset navigation may shift under concurrent updates; deep page and 50k+ row performance remain untested. Reports, Fleet, Customers, Reservations, Contracts and Maintenance are not fully server-paginated by this change. Payments PR #27 passed GitHub CI but preview was rate-limited; keep deployment gates explicit.

Rollback: use previous app revision; additive RPC may remain unused.
