# KIRALIS — Commercial pilot plan (owner-approved pricing)

## Scope
Independent Tunisian rental agencies. English-only B2B staff workspace, TND and Africa/Tunis defaults. Fleet, bookings, customers, handover, internal payments and expenses, staff, reporting. Not a customer storefront, payment processor, legally signed contract system or unrestricted AI.

## Founding-customer offer
One complete workspace at 49 TND per agency per month or 490 TND per agency per paid year. First month free for new eligible agencies; paid term begins after the free month. Annual saves 98 TND (16.7%) compared with twelve paid monthly terms. Owner-approved offer, not market-validated or automatically enforced. Three paying monthly agencies yield 147 TND monthly gross revenue before costs and taxes. Invoice manually only after business registration, local tax/invoicing and lawful payment arrangements are reviewed. No automatic subscription charges or gateway configured.

## Launch gates
- Verify commercial hosting entitlement. Vercel Hobby is personal/noncommercial: https://vercel.com/docs/plans/hobby. Evaluate eligible paid plan or Netlify Free (commercial projects supported subject to usage limits), without purchasing or migrating until approved. https://www.netlify.com/blog/introducing-netlify-free-plan/ ; https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/
- Set up and test custom SMTP for external users, sender domain, confirmation, password recovery and invitations. Default Supabase SMTP is restricted: https://supabase.com/docs/guides/auth/auth-smtp. Do not disable confirmations to bypass this.
- Exact deployed Git SHA, passing quality and high/critical production audit, committed frozen lockfile, rollback and backup/restore drill, review remaining DB security advisories and concurrent payments/bookings. Verify all 15 browser workflows desktop and mobile; use synthetic data in an authorized test agency. Do not use real client records for QA.
- Review personal-data processing, access, retention/deletion, customer agreements, local legal/tax obligations and business registration with qualified local advice. Define incident contact and support process. No real agency data before these gates.
- Gemini stays off until explicit privacy, quota, budget and rate-limit review.

## Guided first-month pilot
Days 1–2: owner onboarding, roles, fleet and synthetic demo. Days 3–7: dispatch and bookings after launch gates, daily feedback. Days 8–30: financial and maintenance reconciliation, reporting, issue resolution and confirmation of the preferred paid term. Define success as core flows completed without critical defects, documented owner acceptance, permission checks and agreed pricing/support; not guaranteed sales.

## Dependency remediation
The initial audit on 0f20c99 reported two high PostCSS advisories (GHSA-6g55-p6wh-862q and GHSA-r28c-9q8g-f849), due to Next's nested 8.4.31. Root PostCSS and override pinned to 8.5.33, already resolved at root in generated candidate. Test full build and re-run production audit; do not assume success. Retain lock generation until exact updated lock is captured and committed. Next.js 15 maintenance security support currently extends through January 31, 2027: https://nextjs.org/support-policy ; plan a separately tested major upgrade. 

The corrected production audit (run 46167747993) reported no high/critical advisories across 82 checked packages. Generated lockfile captured from that run and SHA-256 verified before committing; subsequent CI must pass using the committed lock without regeneration. This is a scoped registry audit, not a full security certification.

## Current rollout

See [first customer pilot runbook](first-customer-pilot-runbook.md). Optional Netlify configuration staged; no hosting switch, SMTP activation or administrator grant. Corrected public browser smoke suite passed at 23bb32a. Signed-in acceptance and provider checks remain pending.
