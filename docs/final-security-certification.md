# Final security certification — acceptance record

Status: NO-GO for paid launch. This is a release gate, not a security certificate.

Baseline main 6fe90e65c88b885a76d34d89b8e952c0869056dd: 339 unit/contract tests and 30 HTTP / 21 browser smoke checks passed; Vercel status success. New revision must be tested separately.

## Changes
- Customer and fleet creation require the intended agency header, checked against authenticated server context before mutation. The header is not an authorization credential. Reject stale workspace with 409; never trust browser tenant IDs in inserts. Client refuses mismatched response tenant.
- Vercel uses frozen Bun installation instead of npm resolution. Verify the actual provider Bun version, successful preview, and exact dependency lock; do not switch the runtime.
- Read-only SQL acceptance checks detect RLS and privileged RPC grant drift and report commercial configuration blockers. The name allowlist is not proof of authorization; test each exact signature and unauthorized role independently.

## Live catalog baseline
Four passed: all public tables have RLS, no anonymous privileged functions executable, no private privileged functions executable by authenticated users, public authenticated RPC name allowlist matches 18 entries.
Three failed: no registered platform administrator, no verified administrator MFA, commercial write enforcement disabled. Do not enable enforcement or grant administrators until operator identity and isolated acceptance are established. No production data or settings were modified.

## Required remaining acceptance
- In isolated project with synthetic data, exercise all public RPCs with no session, authenticated outsider, owner, manager, agent, suspended member, administrator AAL1/AAL2. Verify cross-tenant denial, duplicate/overlap concurrency, ledger bounds, stale browser tabs, support/export during expiry, and rollback. Record results per RPC and deployed SHA.
- Verify migration history via clean isolated replay, compare catalog, perform backup restore. No destructive replay on live project.
- Confirm external SMTP, account verification, production hostname and proxy/origin behavior; review leaked-password warning and commercial hosting eligibility.
- Keep Gemini disabled pending distributed usage controls. Separate demo workspace from real data. Review repository visibility and branch protections in GitHub account settings.
- Review every API mutation for stale workspace scope; creation routes fixed here, other entity-specific mutations remain in scope for follow-up. Do not claim full coverage from static tests.
- Activate verified administrator + MFA, test expiry enforcement in staging before enabling live. Obtain legal/privacy/billing clearance and supervise pilot.

See docs/first-customer-pilot-runbook.md and docs/final-launch-acceptance.md.
