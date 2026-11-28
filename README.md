# KIRALIS

English-only B2B car rental agency workspace. Built with Next.js, React, TypeScript, Tailwind, Supabase Auth/PostgreSQL and Vercel.

## Product scope

- Dashboard, fleet, seasonal pricing and vehicle document compliance.
- Customers, authorized drivers, reservations and dispatch calendar.
- Internal contract preparation sheets and pickup/return inspection records.
- Internal TND payments, refundable deposits, expenses and service history.
- Operational and financial reports, staff invitations, access controls and audit history.
- Read-only operations assistant; optional Gemini guidance is disabled by default.

These features are implemented in source; production readiness depends on the release gates in `docs/`. The contract preview is not a signed rental agreement, payment records do not transfer money, and service schedules do not automatically block reservations.

## Development

Use the existing Bun-based workflow with Node.js 20+.

```sh
bun install --frozen-lockfile
cp .env.example .env.local
bun run dev
bun run typecheck
bun run lint
bun run test
bun run build
```

CI uses Bun 1.4.5 and a pinned test runner. The generated lockfile is committed; CI uses frozen installation without regeneration. Run `bun run audit:prod` for high/critical production advisories. Do not commit secrets.

Required configuration: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Set a trusted canonical app URL for production auth redirects. Never use a service-role key or secret key in a public variable.

Optional AI: `KIRALIS_ENABLE_GEMINI=true`, `GEMINI_API_KEY` and `GEMINI_MODEL` on the server only, after privacy and budget review. The standard assistant needs no AI key.

## Release

Production source is `main`. Review the actual GitHub Actions checks, Vercel deployment status, migration history and signed-in acceptance results independently. Do not interpret a successful build as database or security certification.

- [Release assessment](docs/production-release-checklist.md)
- [Finance gates](docs/finance-release-gates.md)
- [Maintenance gates](docs/maintenance-release-gates.md)
- [Team and settings gates](docs/team-settings-release-gates.md)
- [Platform hardening gates](docs/platform-hardening-release-gates.md)

- [Commercial pilot plan](docs/commercial-pilot-plan.md)

### Commercial pilot

See [first customer pilot runbook](docs/first-customer-pilot-runbook.md) for administrator activation, optional commercial-eligible hosting, external authentication email setup and pilot acceptance. The optional Netlify configuration does not switch the current deployment automatically.
