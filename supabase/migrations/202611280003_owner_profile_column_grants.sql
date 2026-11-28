-- KIRALIS — Owner profile editing: narrow authenticated UPDATE column grants.
-- Restrict only the agency identity fields exposed in /api/settings.
-- Preserves owner RLS, the immutable identity trigger, and server-side onboarding RPC.
BEGIN;
DO $$
BEGIN
  IF to_regclass('public.agencies') IS NULL OR
     to_regprocedure('public.has_agency_role(uuid,public.agency_role[])') IS NULL
  THEN
    RAISE EXCEPTION 'KIRALIS agency profile prerequisites are not installed.';
  END IF;
END $$;

REVOKE UPDATE ON TABLE public.agencies FROM PUBLIC,anon,authenticated;
REVOKE UPDATE (
  id, name, legal_name, slug, tax_id, email, phone, city, address,
  country_code, currency_code, currency_minor_unit, timezone,
  default_locale, vat_rate_bps, created_by, created_at, updated_at
) ON TABLE public.agencies FROM PUBLIC,anon,authenticated;

GRANT UPDATE (name,legal_name,email,phone,city,address)
  ON TABLE public.agencies TO authenticated;

ALTER TABLE public.agencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agencies FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS agencies_update_owner_only ON public.agencies;
CREATE POLICY agencies_update_owner_only ON public.agencies
  FOR UPDATE TO authenticated
  USING (public.has_agency_role(id,ARRAY['owner']::public.agency_role[]))
  WITH CHECK (public.has_agency_role(id,ARRAY['owner']::public.agency_role[]));

COMMIT;
