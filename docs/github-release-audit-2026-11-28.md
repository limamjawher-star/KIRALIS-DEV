# GitHub release audit — 2026-11-28

All ten open stacked PR heads were checked individually against GitHub check-runs and commit status. The combined code quality job (TypeScript, lint, tests, build) succeeded at each audited head. Vercel returned “Deployment rate limited — retry in 24 hours” on nine; PR 20 deployed successfully. This is a provider quota failure, not a code-quality failure. Historical statuses must not be overwritten or marked successful manually.

| PR | Audited head | GitHub job | Vercel |
|---|---|---|---|
| 14 | 823870a | pass | rate limited |
| 16 | 007dc16 | pass | rate limited |
| 17 | bc7ba05 | pass | rate limited |
| 18 | b66acdf | pass | rate limited |
| 19 | 7ad9328 | pass | rate limited |
| 20 | f363e2d | pass | deployed |
| 21 | 0791d1e | pass | rate limited |
| 22 | d2aa6ca | pass | rate limited |
| 23 | f8936da | pass | rate limited |
| 24 | 785e772 | pass | rate limited |

The latest cumulative development branch is feat/stripe-team-settings-upgrade-20261128. Prefer continuing this branch/PR instead of creating independent redundant preview deployments; do not merge stacked PRs separately. Keep prior branches for traceability until the cumulative release is accepted. Do not retry every old preview. Once Vercel permits builds, deploy only the current verified candidate and perform authenticated UAT. No check is bypassed and no provider setting is changed by this audit. Production main is unchanged.

Additional fix: finance, maintenance, team and profile mutations now require explicit same-origin requests and a matching expected agency header. The header detects stale workspace tabs; it never supplies the authorized tenant or replaces RLS. Verify with two agencies and concurrent browser tabs. New exact-head CI must pass; previous green results do not validate subsequent changes. Finance, maintenance and staff policy migrations still require disposable DB and role/tenant testing, followed by controlled installation. Do not merge/deploy as production before these gates pass. No full security certification or production readiness claim.
