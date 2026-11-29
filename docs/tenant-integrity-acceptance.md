# Multi-tenant isolation & integrity acceptance

## Verified live results (2026-11-28)
- Previous security PR #25 passed its quality job, browser smoke tests, dependency audit and Vercel preview; merged at f199aebe0956d53477ba3ea652f21f2f499c8d5e.
- `verify_live_read_isolation.sql`: executed successfully against live database. Authenticated synthetic nonmember (including simulated aal2) denied all 16 public table reads and seven restricted read RPCs; existing owner's membership, agency read and commercial access positive controls passed. This is role/JWT simulation, not a signed session or proof of two-tenant isolation.
- `verify_live_integrity_readonly.sql`: 20 checks, all zero violations. Includes tenant references, booking overlap, financial balance, duplicate request keys and subscription windows. Snapshot checks do not prove future or concurrent writes.
- No production user, membership, business record, or configuration was changed. No personal data exported.

## Staging-only suite
`verify_isolated_tenant_matrix.sql` is a new transaction-scoped fixture suite for a disposable, empty, fully migrated Supabase database. It refuses any existing agencies or Auth users. It provisions two synthetic agencies and seven synthetic identities; exercises role simulation, pending/approved/expired status, cross-tenant writes, admin AAL1/AAL2, role-limited writes, and expired support. It rolls back. It has NOT been executed; only production and an unrelated inactive project were available. Use psql with ON_ERROR_STOP, no production credentials, no real customer data. Inspect exact migrations and test results before claiming a pass.

Remaining gates: clean migration replay; genuine verified external sign-in and real browser two-tenant testing; each of 18 RPC signatures under authorized and unauthorized roles, invitation replay, booking and finance races with separate connections, successful payment/refund lifecycle and reconciliation, backup restore, commercial admin registration/MFA, enforcement and SMTP. Simulated claims do not test token validation or real MFA. Existing live enforcement stays off until approval and staging acceptance. No certification or paid-launch approval is implied.
