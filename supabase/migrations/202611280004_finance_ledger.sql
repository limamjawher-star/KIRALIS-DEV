
-- DRAFT: review and test on a disposable database before installation.
-- Internal recording only; never processes money or stores card details.
BEGIN;
CREATE TABLE public.finance_entries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE RESTRICT,
 reservation_id uuid,
 request_id uuid NOT NULL,
 kind text NOT NULL CHECK (kind IN ('rental_payment','rental_refund','deposit_received','deposit_refunded','expense')),
 amount_minor bigint NOT NULL CHECK (amount_minor BETWEEN 1 AND 1000000000),
 currency_code text NOT NULL DEFAULT 'TND' CHECK (currency_code='TND'),
 method text NOT NULL CHECK (method IN ('cash','bank_transfer','card_external','other')),
 memo text NOT NULL DEFAULT '' CHECK (char_length(memo)<=240),
 recorded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
 created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT finance_request_unique UNIQUE (agency_id,request_id),
 CONSTRAINT finance_reservation_tenant_fk FOREIGN KEY (agency_id,reservation_id)
 REFERENCES public.reservations(agency_id,id) ON DELETE RESTRICT,
 CONSTRAINT finance_kind_reservation CHECK ((kind='expense' AND reservation_id IS NULL AND char_length(btrim(memo))>0) OR (kind<>'expense' AND reservation_id IS NOT NULL))
);
CREATE INDEX finance_agency_created ON public.finance_entries(agency_id,created_at DESC,id);
CREATE INDEX finance_booking_kind ON public.finance_entries(agency_id,reservation_id,kind);
ALTER TABLE public.finance_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_entries FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.finance_entries FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.finance_entries TO authenticated;
GRANT INSERT (agency_id,reservation_id,request_id,kind,amount_minor,method,memo) ON public.finance_entries TO authenticated;
CREATE POLICY finance_read_managers ON public.finance_entries FOR SELECT TO authenticated
 USING (public.has_agency_role(agency_id,ARRAY['owner','manager']::public.agency_role[]));
CREATE POLICY finance_insert_managers ON public.finance_entries FOR INSERT TO authenticated
 WITH CHECK (recorded_by=(SELECT auth.uid()) AND public.has_agency_role(agency_id,ARRAY['owner','manager']::public.agency_role[]));

-- Private trigger needs elevated privileges solely to lock the reservation and audit.
-- All authorization is checked before touching tenant records.
CREATE FUNCTION kiralis_private.guard_finance_entry() RETURNS trigger
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE b public.reservations%ROWTYPE; rental_balance bigint; deposit_balance bigint;
BEGIN
 IF auth.uid() IS NULL OR NEW.recorded_by IS DISTINCT FROM auth.uid()
    OR NOT public.has_agency_role(NEW.agency_id,ARRAY['owner','manager']::public.agency_role[]) THEN
   RAISE EXCEPTION 'Finance access denied' USING ERRCODE='42501';
 END IF;
 IF NOT EXISTS (SELECT 1 FROM public.agencies a WHERE a.id=NEW.agency_id AND a.currency_code='TND') THEN
   RAISE EXCEPTION 'TND ledger only' USING ERRCODE='23514';
 END IF;
 IF NEW.kind='expense' THEN RETURN NEW; END IF;
 -- Serialized writes; the subsequent aggregate must observe the prior committed writer.
 IF pg_catalog.current_setting('transaction_isolation') <> 'read committed' THEN
   RAISE EXCEPTION 'Finance writes require read committed' USING ERRCODE='40001';
 END IF;
 SELECT * INTO b FROM public.reservations r WHERE r.agency_id=NEW.agency_id AND r.id=NEW.reservation_id FOR UPDATE;
 IF NOT FOUND OR b.currency_code<>'TND' THEN RAISE EXCEPTION 'Invalid booking' USING ERRCODE='23514'; END IF;
 IF NEW.kind IN ('rental_payment','deposit_received') AND b.status NOT IN ('confirmed','active','completed') THEN
   RAISE EXCEPTION 'Booking is not eligible for collection' USING ERRCODE='23514';
 END IF;
 SELECT COALESCE(sum(CASE kind WHEN 'rental_payment' THEN amount_minor WHEN 'rental_refund' THEN -amount_minor ELSE 0 END),0),
        COALESCE(sum(CASE kind WHEN 'deposit_received' THEN amount_minor WHEN 'deposit_refunded' THEN -amount_minor ELSE 0 END),0)
 INTO rental_balance,deposit_balance FROM public.finance_entries WHERE agency_id=NEW.agency_id AND reservation_id=NEW.reservation_id;
 IF (NEW.kind='rental_payment' AND rental_balance+NEW.amount_minor>b.total_minor)
 OR (NEW.kind='rental_refund' AND NEW.amount_minor>rental_balance)
 OR (NEW.kind='deposit_received' AND deposit_balance+NEW.amount_minor>b.deposit_minor)
 OR (NEW.kind='deposit_refunded' AND NEW.amount_minor>deposit_balance) THEN
   RAISE EXCEPTION 'Amount exceeds permitted balance' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION kiralis_private.guard_finance_entry() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER finance_guard BEFORE INSERT ON public.finance_entries FOR EACH ROW EXECUTE FUNCTION kiralis_private.guard_finance_entry();
CREATE FUNCTION kiralis_private.audit_finance_entry() RETURNS trigger
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 INSERT INTO public.audit_logs(agency_id,actor_user_id,action,entity_type,entity_id,metadata)
 VALUES(NEW.agency_id,NEW.recorded_by,'finance.entry_recorded','finance_entry',NEW.id,
 pg_catalog.jsonb_build_object('kind',NEW.kind,'amount_minor',NEW.amount_minor,'reservation_id',NEW.reservation_id));
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION kiralis_private.audit_finance_entry() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER finance_audit AFTER INSERT ON public.finance_entries FOR EACH ROW EXECUTE FUNCTION kiralis_private.audit_finance_entry();
COMMIT;
