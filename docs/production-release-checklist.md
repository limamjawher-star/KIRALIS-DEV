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
