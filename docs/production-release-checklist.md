# Production release checklist — 2026-11-28

Main contains upgrades 1–11 and passed CI at 9c7454c. The owner provided evidence of a current Vercel production redeploy of the equivalent candidate. GitHub's historical Vercel rate-limit status is not a current domain availability test.

Live schema inventory: one agency, one membership, one vehicle, one customer, zero reservations at the time of review. RLS enabled on all 11 existing public business tables. Finance and maintenance tables absent. Staff table had SELECT only, so the original draft membership update policy would not enable the UI. The revised 006 migration grants only role/status, preserves owner-only RLS, guards single-action changes and audits changes. No existing rows are edited by these migrations.

## Release gates

- Verify application of finance, maintenance and staff migrations against the live migration history and catalog; do not blindly replay older migrations (live history uses different timestamps).
- Run role-scoped SQL checks with rollback; disposable environment, simultaneous payment requests and two real staff/agency accounts still required before commercial acceptance.
- Verify login, agency creation, invitation acceptance, vehicle/customer CRUD, booking conflicts, contract/inspection print, expense/service recording, reports and assistant in signed-in desktop and mobile browsers.
- Regenerate dependency lockfile, review dependency advisories, verify authenticated browser latency and accessibility.
- Confirm password protection settings and review exposed SECURITY DEFINER RPC authorization; do not indiscriminately revoke required RPC access.
- Confirm actual subscription/payment arrangement, privacy and terms, backups/restore and customer support process before charging agencies.
- Do not enable Gemini without provider privacy/quotas and distributed rate limits.
- Keep production on main; verify exact-head CI and deployment for each release.

No claim of complete commercial readiness is made.

## Acceptance evidence — 2026-11-28

- Main 3bbbbf3: all GitHub code checks passed ([run 46163912087](https://github.com/limamjawher-star/KIRALIS-DEV/actions/runs/46163912087)); historical Vercel deployment status remains rate-limited. The public URL could not be fetched from the test environment.
- Live finance, maintenance and staff migrations installed in the previous release step. Owner rollback smoke tests passed for reservation pricing/overlap, payment/refund/deposit limits, expense and service audit and duplicate protection.
- Live SQL acceptance: two synthetic agencies and five synthetic auth rows, all within one rolled-back transaction. Verified owner promotion/demotion, suspension/reactivation and access loss, staff audit, dual role/status mutation rejection, invitation creation, wrong-email denial, verified acceptance and replay rejection, manager staff/profile write denial, manager expense/service/booking/contract creation, agent finance/service/audit read/write denial, agent contract insert denial and pickup inspection success, foreign-agency record reads and booking status transition denial. Verified after rollback: one original agency/user/membership/vehicle/customer, zero bookings/finance/service rows and zero retained QA agencies.
- Remaining: actual browser login sessions, complete CRUD and print/CSV flows, two concurrent payment/booking sessions, return inspection acceptance, production revision parity, password and RPC advisor review, performance and lockfile. SQL simulations do not verify auth email delivery, real browser sessions, API behavior or device rendering.
- Acceptance source fix: replace remaining unbounded JSON reads on staff changes, invitations, invitation acceptance, settings and onboarding with the existing byte-limited parser. New CI is required. No change to database or existing records in this source fix.

## Database optimization follow-up

See [database and workspace refinement](database-optimization-and-security-review.md) for applied migration version, live policy tests, remaining security advisories and UI acceptance requirements.

## Dependency and commercial pilot

See [commercial pilot plan](commercial-pilot-plan.md). Five candidate unused direct dependencies removed; CI source-reference guard passed. Pinned Bun/test runner/actions; first generated frozen install passed, but production audit found two high PostCSS advisories. Targeted PostCSS override staged; exact-head audit, build and committed lockfile still required. No paid service or customer billing enabled.

See [customer operations and recovery](customer-operations-and-recovery.md) for onboarding, support, limited exports, and backup/restore gates.

## Final acceptance and benchmarking

See [final launch acceptance](final-launch-acceptance.md) for repeatable built-production smoke tests, benchmark methodology and signed-in/commercial release gates.
