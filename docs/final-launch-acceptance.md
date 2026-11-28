# KIRALIS commercial acceptance gates

Baseline e691f42 passed all quality and dependency checks; Vercel rate-limited the exact revision. This change introduces a built-production HTTP and real Chrome smoke test in existing CI without production credentials or new application packages. Tests run against the loopback standalone build, with Supabase/Gemini environment removed, and no live customer data. Public/auth pages, anonymous protected route redirects and unavailable configuration API behavior; pricing copy; 360, 390, 768 and 1440 px viewport checks; navigation, theme persistence and uncaught browser exceptions. Measurements are ten sequential warm HTTP samples per public route, local TTFB and HTML size, plus browser navigation duration. Not production latency, load testing, or Core Web Vitals. CI thresholds are generous regression smoke ceilings, not an SLA. No test data persisted. Auth query normalization fixes repeated and inherited query parameters.

## Required signed-in acceptance (not covered by local browser smoke)
Record exact deployed SHA, date, device and pass/fail, using an authorized separate test agency and synthetic data. No real customer records. Confirm:
1. External signup, verification, login, password reset and sign-out.
2. Agency registration, pending approval, admin MFA enrollment and challenge, owner approval.
3. Owner/manager/agent roles, invite acceptance, suspension and cross-tenant denial.
4. Vehicle and customer creation/edit, seasonal pricing and authorized drivers.
5. Reservation creation/quote, conflict and concurrent booking; confirmation, pickup, return, print.
6. Rental payment/refund/deposit concurrent operations; finance and maintenance totals, reports CSV.
7. Subscription first month, monthly 49 TND/yearly 490 TND; paid confirmation, expiry, renewal, support and scoped JSON export.
8. Desktop and phone layouts, dark mode, keyboard navigation, focus and A4 print.
9. Real browser performance at representative dataset sizes, p50/p95 per key flow; benchmark on test deployment without customer data; set targets and record test conditions.
10. Backup/recovery drill into isolated authorized project, restore validation, RLS, counts and rollback.

## Release decision — do not charge customers until all gates are cleared
- Exact-head CI and commercial-eligible hosting; Vercel Hobby is noncommercial. Confirm actual account plan and deployment.
- Custom SMTP verified by real external test mail. No signup email bypass.
- Verify operator identity and grant platform administrator using trusted SQL, complete MFA in browser. No admin auto-grant.
- Confirm business registration, tax/invoicing, privacy/data handling, support terms and lawful payment collection. No fiscal invoice or payment gateway implemented.
- Review current dependency and database security findings, run signed-in two-agency isolation and concurrency tests. Leaked password protection status and privileged RPC warnings need review.
- Confirm restore drill and incident escalation, support access during restrictions, and explicit enforcement rollout approval. Keep monitoring mode until approved.
- No production launch, new paid plan, or real customer import authorized by this test change. Initial pilot: three agencies, first month free then 49 TND monthly or 490 TND annually, agreed terms and guided onboarding.

See GitHub Actions logs for exact-run HTTP/browser measurements; report failures explicitly. A green local smoke job does not certify authenticated production readiness.

## Initial measured evidence — 2026-11-28

Run 46176214442: production build passed, 30 HTTP assertions passed, Chrome 158 started. Local HTTP warm samples (10 each), median/p95/median TTFB in ms and decoded HTML bytes: welcome 12/37/8/76468; pricing 7/10/5/36478; login 5/6/4/27521; signup 5/8/4/30013. Mobile pricing assertion failed; offer text grouping and whitespace normalization corrected for the next run. Browser smoke success not yet established at that revision. These are CI loopback results only.

Read-only live PostgreSQL owner-context EXPLAIN ANALYZE, 10 warm executions per 25-row query (median/p95 ms): fleet .2255/.274; customers .211/.244; reservations .017/.036; finance .0225/.035; maintenance .015/.027. Very small current dataset; no network or load benchmark. No records modified. 16/16 public tables RLS, zero anonymous executable public SECURITY DEFINER functions, 12 commercial write guards, zero platform administrators; enforcement off. Advisors: 18 authenticated SECURITY DEFINER warnings, leaked-password protection disabled, three no-policy info findings, 31 unused-index info findings. No error-level findings. Review before pilot.

## Successful corrected smoke run

Run 46176410291 at 23bb32a passed both jobs, 30 HTTP checks and 21 Chrome checks. Local warm HTTP median/p95 ms: welcome 17/20, pricing 9/12, login 7/12, signup 7/13. This does not verify live hosting or signed-in workflows. See [first customer pilot runbook](first-customer-pilot-runbook.md) for actual account, hosting, SMTP and pilot gates.
