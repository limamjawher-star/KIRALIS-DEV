
# Finance ledger — draft release gates
Internal recording only, TND millimes, owners/managers only. No card processing, invoice generation, tax filings, automatic deposit retention or profit accounting. All amounts describe independently verified external movements.
 
Migration 202611280004 is a repository-authored draft following the existing migration sequence. Supabase CLI and disposable DB verification were not available in this development pass; do not apply to production before reviewing it against the target database and running integration tests. Verify prerequisites (core tables, private schema, role helper), grants, RLS for two tenants and three roles, recorded actor, unique request IDs, rollback on audit failure, concurrent partial payments/refunds and deposits, cancellation/refund flow, and PostgREST schema cache. Run database advisors. Test duplicate requests including lost responses; retry identity is kept only in the open form, not across reloads. Verify print/receipts separately.
 
Current reads are capped at 1,000 rows per table with exact count detection; if incomplete, disable totals and creation, rather than present inaccurate balances. Implement server-side aggregation/pagination before scaling. Expenses are append-only; correction/reversal and categorized accounting remain future work. No deployment or live migration applied.
