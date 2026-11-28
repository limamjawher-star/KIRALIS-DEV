
-- Owner-only staff changes. No owner transfer or member deletion.
BEGIN;
REVOKE DELETE ON TABLE public.agency_memberships FROM PUBLIC,anon,authenticated;
REVOKE UPDATE ON TABLE public.agency_memberships FROM PUBLIC,anon,authenticated;
GRANT UPDATE (role,status) ON TABLE public.agency_memberships TO authenticated;
DROP POLICY IF EXISTS memberships_delete_owner_only ON public.agency_memberships;
DROP POLICY IF EXISTS memberships_update_controlled ON public.agency_memberships;
CREATE POLICY memberships_update_controlled ON public.agency_memberships
 FOR UPDATE TO authenticated
 USING (
 user_id<>(SELECT auth.uid())
 AND role IN ('manager'::public.agency_role,'agent'::public.agency_role)
 AND status IN ('active'::public.membership_status,'suspended'::public.membership_status)
 AND public.has_agency_role(agency_id,ARRAY['owner']::public.agency_role[])
 )
 WITH CHECK (
 user_id<>(SELECT auth.uid())
 AND role IN ('manager'::public.agency_role,'agent'::public.agency_role)
 AND status IN ('active'::public.membership_status,'suspended'::public.membership_status)
 AND public.has_agency_role(agency_id,ARRAY['owner']::public.agency_role[])
 );
-- Direct authenticated writes must follow the same single-action rule as the API.
CREATE FUNCTION kiralis_private.guard_staff_access_change() RETURNS trigger
 LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN
 IF current_user='authenticated' THEN
  IF (OLD.role IS DISTINCT FROM NEW.role) AND (OLD.status IS DISTINCT FROM NEW.status) THEN
   RAISE EXCEPTION 'Change role or status, not both' USING ERRCODE='23514';
  END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION kiralis_private.guard_staff_access_change() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER staff_access_guard BEFORE UPDATE ON public.agency_memberships
 FOR EACH ROW EXECUTE FUNCTION kiralis_private.guard_staff_access_change();

CREATE FUNCTION kiralis_private.audit_staff_access_change() RETURNS trigger
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF OLD.role IS DISTINCT FROM NEW.role OR OLD.status IS DISTINCT FROM NEW.status THEN
  INSERT INTO public.audit_logs(agency_id,actor_user_id,action,entity_type,entity_id,metadata)
  VALUES(NEW.agency_id,auth.uid(),'membership.access_changed','agency_memberships',NEW.id,
   pg_catalog.jsonb_build_object('old_role',OLD.role,'new_role',NEW.role,'old_status',OLD.status,'new_status',NEW.status));
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION kiralis_private.audit_staff_access_change() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER staff_access_audit AFTER UPDATE ON public.agency_memberships
 FOR EACH ROW EXECUTE FUNCTION kiralis_private.audit_staff_access_change();
-- Existing immutable membership identity and last-owner guards remain intact.
COMMIT;
