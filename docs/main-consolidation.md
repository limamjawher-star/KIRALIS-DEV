# Main branch consolidation

The owner requested that all cumulative upgrades be visible on main. PR #24 contains every earlier open upgrade head (#14, #16–23), verified by Git ancestry. Upgrade 11 CI initially failed at frozen lockfile installation: the existing bun.lock still includes obsolete workspace metadata and firebase-tools. Restore the previously successful bun install --no-save command while keeping TypeScript, lint, tests and production build mandatory in the workflow. Regenerate and verify the lockfile with Bun before reinstating frozen installation. This is not a dependency vulnerability audit.

Source merge is not a live deployment or production readiness certification. Finance, maintenance and staff-access migrations remain unapplied/unverified; complete disposable database and authenticated acceptance testing before commercial use. Vercel may still rate limit builds. Existing release-gates documents remain applicable.
