-- KIRALIS 0012 — prevent cross-agency contract-state inference.
-- Additive hardening: only replaces the 0010 validation trigger function.
-- Authorization MUST precede reservation lookup, including errors.
BEGIN;
CREATE OR REPLACE FUNCTION public.guard_rental_contract_draft()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_reservation_status public.reservation_status;
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- AUTHORIZE FIRST: do not reveal whether another agency's reservation
    -- exists, is confirmed, or is otherwise eligible via error differences.
    IF NEW.created_by IS DISTINCT FROM auth.uid()
       OR NOT public.has_agency_role(
         NEW.agency_id, ARRAY['owner','manager']::public.agency_role[]
       ) THEN
      RAISE EXCEPTION 'Owner or Manager of this agency required.'
        USING ERRCODE='42501';
    END IF;
    IF NEW.status <> 'draft'::public.rental_contract_status OR
       NEW.template_version <> 'draft-v1' THEN
      RAISE EXCEPTION 'Only versioned draft contract records may be created.'
        USING ERRCODE='42501';
    END IF;
    SELECT r.status INTO v_reservation_status
      FROM public.reservations r
     WHERE r.agency_id = NEW.agency_id AND r.id = NEW.reservation_id
     FOR SHARE;
    IF NOT FOUND OR v_reservation_status NOT IN
       ('confirmed'::public.reservation_status,
        'active'::public.reservation_status,
        'completed'::public.reservation_status) THEN
      RAISE EXCEPTION 'Only confirmed, active, or completed reservations support draft contracts.'
        USING ERRCODE='23514';
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    -- No ordinary client has UPDATE permission. Defense in depth prevents
    -- accidental bypass by future migrations or privileged direct writes.
    IF NEW.agency_id IS DISTINCT FROM OLD.agency_id OR
       NEW.reservation_id IS DISTINCT FROM OLD.reservation_id OR
       NEW.contract_number IS DISTINCT FROM OLD.contract_number OR
       NEW.template_version IS DISTINCT FROM OLD.template_version OR
       (NEW.created_by IS DISTINCT FROM OLD.created_by
        AND NOT (NEW.created_by IS NULL AND OLD.created_by IS NOT NULL)) OR
       NEW.created_at IS DISTINCT FROM OLD.created_at OR
       NEW.status IS DISTINCT FROM OLD.status THEN
      RAISE EXCEPTION 'Draft contract identity and status are immutable in phase 10A.'
        USING ERRCODE='42501';
    END IF;
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$;


REVOKE ALL ON FUNCTION public.guard_rental_contract_draft()
  FROM PUBLIC,anon,authenticated;
COMMIT;
