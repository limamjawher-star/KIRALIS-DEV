# SaaS administration foundation

Owner-approved offer: 49 TND per paid month, 490 TND per paid year, one initial calendar month free. UTC timestamps, exclusive end boundary. Existing agencies receive a new full month from migration rollout; new agencies receive one trial when created, atomically through a trigger. No repeated trial reset exposed. Multiple agency creation abuse and business-identity eligibility require separate onboarding approval controls. Manual receipt recording starts after the trial or extends the current term; expired terms restart from current time. Active plan switches are blocked until the paid term ends. Optimistic version and unique receipt reference guard duplicate/conflicting records. No payment gateway, invoice issuance, automatic renewals, refund handling, tax calculation or hard enforcement. No rental records or customer PII shown in admin directory. Expiry is computed, not dependent on cron.

## Access bootstrap
Platform admin is independent of agency roles. No client grant path. Verify the operator's Supabase Auth user UUID and confirmed email in the dashboard. Then in the trusted project SQL editor run:
```sql
INSERT INTO public.platform_administrators(user_id)
SELECT id FROM auth.users
WHERE id = '<verified operator UUID>'::uuid AND email_confirmed_at IS NOT NULL
ON CONFLICT DO NOTHING;
```
Never put a real UUID or email in the public repository. No admin granted automatically. Revoke in trusted SQL editor by deleting the verified operator's registry row. Require MFA before real billing operations; admin rechecks registry and verified email in RPC. No service-role keys. Admin page /platform-admin and owner /settings/subscription. Admin directory paginated at 50 agencies; recent 20 confirmed terms.

Migration source staged in main. Apply only after rollback SQL verification; historical live migration timestamp can differ from source filename. Test with synthetic actors, verify nonadmin denial, isolation, duplicate reference and stale version, new trial creation, and renewal math. Commercial hosting, SMTP, signed-in acceptance, billing legality and complete access enforcement remain gates. Do not automatically block expired agencies until all RLS and RPC paths are covered, including direct Data API access and read/export recovery.

See [commercial access and revenue](commercial-access-and-revenue.md) for the follow-up controls and activation requirements.

See [subscription confirmations, reminders and MFA](subscription-billing-security.md) for the current security and billing workflow.
