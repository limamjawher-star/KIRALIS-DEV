-- Read-only production catalog acceptance. No customer data or identities are returned.
WITH rpc_allowlist(name) AS (VALUES
 ('accept_agency_invitation'),('agency_commercial_access'),('create_agency'),
 ('create_agency_invitation'),('create_agency_reservation_secure'),('create_support_request'),
 ('has_agency_role'),('is_active_agency_member'),('list_agency_members'),('list_support_requests'),
 ('platform_commercial_overview'),('platform_renewal_queue'),('platform_subscription_directory'),
 ('record_subscription_term'),('resolve_support_request'),('revoke_agency_invitation'),
 ('set_commercial_agency_status'),('transition_reservation_status')
), exposed AS (
 SELECT p.proname::text AS name, p.oid, n.nspname
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname IN ('public','kiralis_private') AND p.prosecdef
), granted AS (
 SELECT name FROM exposed WHERE nspname='public' AND has_function_privilege('authenticated',oid,'EXECUTE')
), checks AS (
 SELECT 'Public tables without RLS' AS gate, count(*)=0 AS passed
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='public' AND c.relkind IN ('r','p') AND NOT c.relrowsecurity
 UNION ALL SELECT 'Anonymous privileged RPC denied',count(*)=0 FROM exposed WHERE has_function_privilege('anon',oid,'EXECUTE')
 UNION ALL SELECT 'Authenticated private privileged functions denied',count(*)=0 FROM exposed WHERE nspname='kiralis_private' AND has_function_privilege('authenticated',oid,'EXECUTE')
 UNION ALL SELECT 'Public RPC allowlist matches exactly', NOT EXISTS (
 SELECT name FROM granted EXCEPT ALL SELECT name FROM rpc_allowlist
 ) AND NOT EXISTS (SELECT name FROM rpc_allowlist EXCEPT ALL SELECT name FROM granted)
 UNION ALL SELECT 'Platform administrator registered',count(*)>0 FROM public.platform_administrators
 UNION ALL SELECT 'Registered administrator has verified MFA', EXISTS (
 SELECT 1 FROM public.platform_administrators a JOIN auth.mfa_factors f ON f.user_id=a.user_id
 WHERE f.status='verified')
 UNION ALL SELECT 'Commercial writes enforced',COALESCE((SELECT enforce_writes FROM kiralis_private.commercial_configuration WHERE singleton),false)
)
SELECT gate,passed FROM checks ORDER BY gate;
