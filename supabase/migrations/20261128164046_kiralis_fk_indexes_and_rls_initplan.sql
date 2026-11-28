BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
-- Foreign-key covering indexes verified against live catalog. Existing indexes retained.
CREATE INDEX IF NOT EXISTS idx_agencies_created_by_fk ON public.agencies (created_by);
CREATE INDEX IF NOT EXISTS idx_agency_invitations_accepted_by_fk ON public.agency_invitations (accepted_by);
CREATE INDEX IF NOT EXISTS idx_agency_invitations_invited_by_fk ON public.agency_invitations (invited_by);
CREATE INDEX IF NOT EXISTS idx_agency_memberships_invited_by_fk ON public.agency_memberships (invited_by);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_user_id_fk ON public.audit_logs (actor_user_id);
CREATE INDEX IF NOT EXISTS idx_customer_drivers_created_by_fk ON public.customer_drivers (created_by);
CREATE INDEX IF NOT EXISTS idx_customers_created_by_fk ON public.customers (created_by);
CREATE INDEX IF NOT EXISTS idx_finance_entries_recorded_by_fk ON public.finance_entries (recorded_by);
CREATE INDEX IF NOT EXISTS idx_maintenance_events_schedule_tenant_vehicle_fk ON public.maintenance_events (agency_id,schedule_id,vehicle_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_events_recorded_by_fk ON public.maintenance_events (recorded_by);
CREATE INDEX IF NOT EXISTS idx_rental_contracts_created_by_fk ON public.rental_contracts (created_by);
CREATE INDEX IF NOT EXISTS idx_reservations_created_by_fk ON public.reservations (created_by);
CREATE INDEX IF NOT EXISTS idx_reservations_updated_by_fk ON public.reservations (updated_by);
CREATE INDEX IF NOT EXISTS idx_vehicle_handover_inspections_recorded_by_fk ON public.vehicle_handover_inspections (recorded_by);
CREATE INDEX IF NOT EXISTS idx_vehicle_seasonal_rates_created_by_fk ON public.vehicle_seasonal_rates (created_by);
CREATE INDEX IF NOT EXISTS idx_vehicles_created_by_fk ON public.vehicles (created_by);
-- Preserve all predicates and roles, caching only the current caller identity.
ALTER POLICY vehicles_insert_owner_manager ON public.vehicles WITH CHECK (public.has_agency_role(agency_id,ARRAY['owner','manager']::public.agency_role[]) AND (created_by IS NULL OR created_by=(SELECT auth.uid())));
ALTER POLICY customers_insert_active_member ON public.customers WITH CHECK (public.is_active_agency_member(agency_id) AND (created_by IS NULL OR created_by=(SELECT auth.uid())));
ALTER POLICY customer_drivers_insert_owner_manager ON public.customer_drivers WITH CHECK (public.has_agency_role(agency_id,ARRAY['owner','manager']::public.agency_role[]) AND created_by=(SELECT auth.uid()));
ALTER POLICY vehicle_seasonal_rates_insert_owner_manager ON public.vehicle_seasonal_rates WITH CHECK (public.has_agency_role(agency_id,ARRAY['owner','manager']::public.agency_role[]) AND created_by=(SELECT auth.uid()));
COMMIT;
