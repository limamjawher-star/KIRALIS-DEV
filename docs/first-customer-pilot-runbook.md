# First customer pilot — operator runbook

## Release evidence (2026-11-28)
Exact tested main revision 23bb32a7c8e0d7dd217d314d09710c637d6f8db0: https://github.com/limamjawher-star/KIRALIS-DEV/actions/runs/46176410291
Both quality and production advisory audit jobs passed. 30 HTTP and 21 real Chrome smoke assertions passed; Chrome 158.0.8127.36, 360/390/768/1440 widths. Isolated loopback, no Supabase credentials. Warm HTTP median/p95 ms (10 samples): welcome 17/20, pricing 9/12, login 7/12, signup 7/13. Not production latency or authenticated acceptance. Vercel rate limited the exact tested revision. One verified Auth user, one approved agency, no platform administrators, no verified TOTP factors, commercial write enforcement off. No user or data changed during this release.

## Gate A — administrator
1. In the trusted Supabase project dashboard, confirm the actual operator account and its Auth UID. Do not publish user identity or credentials.
2. After explicit identity confirmation and authorization, execute the registry grant in the trusted SQL editor:
```sql
INSERT INTO public.platform_administrators(user_id)
SELECT id FROM auth.users
WHERE id = '<verified operator UID>'::uuid AND email_confirmed_at IS NOT NULL
ON CONFLICT DO NOTHING;
```
Check the intended registry row (no automatic first-user rule). Sign in on the intended deployed site, visit /platform-admin, enroll TOTP in a trusted authenticator, and verify. Test sign-out, re-login, AAL1 denial and AAL2 access; record outcomes without secrets. If access must be revoked, remove only the verified user's registry entry in the trusted SQL editor and review Auth sessions. No administrator activation or factor enrollment was performed in this release.

## Gate B — commercial hosting candidate
Vercel Hobby is noncommercial: https://vercel.com/docs/plans/hobby .
Netlify explicitly permits commercial use on Free: https://www.netlify.com/platform/ . Free is credit-limited and sites may pause at exhaustion; not an availability guarantee: https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/ .
Next.js adapter docs: https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/ .
Import GitHub limamjawher-star/KIRALIS-DEV in Netlify, production branch main, base repo root, optional netlify.toml sets build command, .next publish and pinned Bun. Do not export a static site or skip the Next.js adapter. Check actual build logs for frozen install and SSR runtime. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in hosting environment for build/runtime, from trusted Supabase dashboard. Never use secret/service-role keys. Keep Gemini disabled. Do not put keys in GitHub. Check exact preview deploy and signed-in proxy/origin behavior before cutover; no live data import. Leave old host and auth URL unchanged until new host tests succeed; keep rollback route. Use actual assigned HTTPS site hostname, not an invented name. Verify account limits and disable paid auto-recharge. Optional netlify.toml not yet provider-tested; no provider connection, deployment, purchase or domain switch performed.

## Gate C — authentication email
Supabase custom SMTP docs: https://supabase.com/docs/guides/auth/auth-smtp .
Brevo free allowance 300 daily sends, subject to account eligibility and terms: https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan .
Integration: https://developers.brevo.com/docs/supabase-smtp-integration .
1. Create a Brevo account and authenticate a domain you control; create a verified sender. Domain ownership/DNS may cost money and is not assumed. Disable link tracking for auth mail.
2. Generate a dedicated SMTP key; enter credentials only into the trusted Supabase Auth SMTP settings. Host smtp-relay.brevo.com, port 587 (STARTTLS), sender name KIRALIS, verified sender address, SMTP login (not necessarily sender address), SMTP key as password (not API key). Set reasonable Auth rate limits for pilot. Keep email confirmation enabled.
3. With actual chosen HTTPS hostname, configure Supabase Auth Site URL and exact redirect allowlist for /auth/callback and /auth/confirm; check actual callback URLs and recovery query used by the application. No broad wildcard or untrusted host. Keep existing authorized URLs during transition if needed, then remove old host only after cutover. If using custom templates, preserve verified Supabase ConfirmationURL/token semantics; no tracking rewrite.
4. Test with a separate authorized external mailbox, not the project-team address: signup, receipt of confirmation, callback, login, resend and reset. Confirm intended domain, no login loops, reset and sign-out. Check provider logs without exposing tokens.
No SMTP settings changed; available project connector does not provide Auth configuration writes. No keys requested or stored, no emails sent.

## Gate D — first three agencies
No customer outreach or signup performed here. Before real records, confirm commercial eligibility, personal-data agreements and local legal/tax obligations, verify external SMTP and admin access, complete signed-in two-agency isolation, concurrency and browser acceptance, and restore drill. Keep monitoring mode until authorized.
- Pre-pilot: invite three consenting independent agencies to a synthetic demonstration; agree pilot contacts, test scope, privacy and support.
- Day 1: create account, verify email, approve agency; approval starts full free calendar month. Owner completes checklist, demo vehicle and customer, booking.
- Days 2–7: supervised booking, pickup and return, ledger, staff permissions, CSV/JSON, mobile; no critical defects allowed.
- Days 8–21: normal approved pilot operations only after real-data gates; review support requests and operational consistency weekly.
- Days 22–30: confirm willingness to pay and chosen term. 49 TND monthly / 490 TND yearly after trial; no automatic billing. Record payment only once verified external receipt and lawful billing arrangements exist.
Track agency acceptance, time to first booking, critical defects, active usage, and chosen term privately (never public repo).
Three monthly subscriptions = 147 TND/month gross; three annual subscriptions = 1,470 TND per paid year gross; no guarantee of conversions.

## Go/no-go
Account verified + MFA working; commercial host tested; external auth mail tested; legal/privacy and billing arrangements confirmed; authenticated acceptance and backup restore validated; incident/support and read-only rollout plan approved. If any gate fails, pause the pilot and resolve it. No real-data pilot or paid activation has been authorized by this runbook alone.
