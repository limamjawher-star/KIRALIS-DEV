
-- DRAFT: validate on disposable DB before applying. No owner transfer or member deletion.
BEGIN;
REVOKE DELETE ON TABLE public.agency_memberships FROM PUBLIC,anon,authenticated;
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
-- Existing immutable membership guard and transactional audit trigger remain intact.
COMMIT;
