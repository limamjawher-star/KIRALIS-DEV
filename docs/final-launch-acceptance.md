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
