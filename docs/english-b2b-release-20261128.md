# KIRALIS — B2B English-only product release guide
**Date:** 2026-11-28
**Audience:** independent car rental agencies and their authorized employees.
**Status:** Draft product release. Do not claim hosted visual acceptance until signed-in tests pass.

## Product rules
- Business-only, agency/staff workspace. Not a customer marketplace or public rental website.
- UI language is English. Old FR/AR locale data remain readable where necessary, but runtime copy is English and document direction LTR.
- Mobile-first touch navigation: Home, Bookings, Fleet, Customers, More. All employee actions remain role-gated.
- Keep the premium KIRALIS obsidian/cobalt aesthetic with clear information hierarchy; no dashboard placeholders or synthetic revenue.
- Money uses integer millimes and 3-decimal TND, never floating-point currency calculations.
- Customers and employee identity records remain private to their own agency through Supabase RLS.

## What's implemented
| Area | Status | User-facing notes |
|---|---|---|
| Dashboard | Working code | Real vehicle/booking aggregates; explicitly not collected revenue |
| Reservations | Working code + DB | Database-authoritative quotes, confirmation transitions and overlap constraint |
| Fleet | Working code | Vehicles, status, compliance and seasonal pricing |
| Customers & drivers | Working code | Role-restricted records, driver eligibility and verification flags |
| Calendar | Working code | Dispatch/availability based on reservations |
| Compliance | New active page | Insurance, road-tax and inspection deadlines from vehicle records |
| Contracts | Draft registry | Only private contract drafts, not a legally issued or signed agreement |
| Vehicle handover | Working code + DB | Pickup/return condition records and staff attestation; no customer signatures |
| Reports | Working code | Reservation metrics only, not collected revenue |
| Agency settings | New owner-only editor | Contact/business identity only; financial defaults protected |
| Staff & invitations | New owner-only workflow | Secure 7-day link; Manager/Agent only; manual link sharing |
| Payments | Not activated | No verified payment ledger or gateway—route intentionally unavailable |
| AI assistant | Not activated | No secure tenant-scoped AI key/retrieval backend |
| Workshop servicing | Not activated | Compliance dates are live; service-order tracking is separate future scope |

## Verified database migrations
- Reservation lifecycle recovery, audit triggers and destructive-grant removal
- Draft contract schema (0010) + tenant guard hardening (0012)
- Pickup/return inspection schema (0011)
- Owner agency contact-profile UPDATE column restrictions
- Staff invitation schema (0009), hashed bearer tokens, email-verified acceptance RPC
- Read-only RLS/catalog checks passed for booking, contract, handover, agency profile and team invitation security
- Team creation/revocation and non-member denial exercised in rolled-back authenticated SQL transactions

## Remaining release gates (must pass before paid pilot)
1. GitHub CI TypeScript, ESLint, all unit/regression tests, and Next.js production build.
2. Vercel currently reports a build-rate limit. Do not infer a successful production deployment from a GitHub build.
3. Signed-in **desktop 1440×900**, **tablet 768×1024**, **phone 390×844** smoke tests for Dashboard, Fleet, Customers, Bookings, Calendar, Contracts, Compliance, Team, Settings and Reports.
4. Verify light/dark contrast, 44px targets, no horizontal scrolling, correct form focus/error states and functional navigation for Owner, Manager and Agent.
5. Two-agency account tests: cross-tenant SELECT/INSERT, invitation creation, acceptance and replay protection, reservation overlap race, payment ledger absent claims, no broad admin grants.
6. Real verified-email staff invitation acceptance and post-join agency selection.
7. Review printed rental preparation sheets with local counsel. Never label draft sheets as signed legal contracts.
8. Review Supabase security advisor (authenticated SECURITY DEFINER RPCs are intentional but must be audited); enable leaked-password protection when supported.
9. Only merge and deploy after approval; verify the exact live production commit and authenticated functionality.
10. The payment ledger, maintenance service orders, legally approved documents/signatures, photo evidence and optional Gemini assistant require separate secure implementation and tests. Do not expose a fake interface for these.

## Performance and simplification
- Removed unused FR/AR module copy bundles and duplicated auth/onboarding messages.
- Removed full-page route transition animation and technical footer.
- Removed non-functional Payments/AI modules from employee navigation.
- Retained deliberately limited animations for mobile selection and drawer feedback.
- Migrated agency settings to a single purpose-built form; server enforces owner role and SQL column grants.
- No stock images or fake charts. Identity uses typography, spacing, and real operational data.

## Invitation handling
- Owner creates a Manager/Agent invitation and copies a private 7-day URL.
- Link must be shared manually; there is no outbound invitation email service.
- Recipients sign in with the exact invited email, verify it, then accept once.
- Server generates a 256-bit random token, persists only its SHA-256 hash via a protected SQL RPC.
- Team roster and invitation history are Owner-only; no self-granted Owner role.
- Client token is shown only once. Lost links must be revoked and replaced.

## Production environment
- Public Supabase URL and publishable key for SSR; no service-role/admin key in browsers.
- Session identity verified with Supabase Auth.getUser and RLS.
- Vercel build quota must be restored before any release claim.
