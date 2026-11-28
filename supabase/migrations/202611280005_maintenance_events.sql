
-- DRAFT: review in a disposable database after finance migration 202611280004.
BEGIN;
ALTER TABLE public.finance_entries ADD CONSTRAINT finance_agency_entry_unique UNIQUE (agency_id,id);
CREATE TABLE public.maintenance_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE RESTRICT,
 vehicle_id uuid NOT NULL,
 request_id uuid NOT NULL,
 kind text NOT NULL CHECK(kind IN ('schedule','complete','cancel')),
 schedule_id uuid,
 title text NOT NULL CHECK(char_length(btrim(title)) BETWEEN 3 AND 100),
 due_date date,
 due_odometer_km integer CHECK(due_odometer_km BETWEEN 0 AND 3000000),
 observed_odometer_km integer CHECK(observed_odometer_km BETWEEN 0 AND 3000000),
 provider text NOT NULL DEFAULT '' CHECK(char_length(provider)<=120),
 notes text NOT NULL DEFAULT '' CHECK(char_length(notes)<=500),
 expense_id uuid,
 recorded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(agency_id,id,vehicle_id),
 UNIQUE(agency_id,request_id),
 UNIQUE(agency_id,schedule_id),
 UNIQUE(agency_id,expense_id),
 FOREIGN KEY(agency_id,vehicle_id) REFERENCES public.vehicles(agency_id,id) ON DELETE RESTRICT,
 FOREIGN KEY(agency_id,schedule_id,vehicle_id) REFERENCES public.maintenance_events(agency_id,id,vehicle_id) ON DELETE RESTRICT,
 FOREIGN KEY(agency_id,expense_id) REFERENCES public.finance_entries(agency_id,id) ON DELETE RESTRICT,
 CHECK (
 (kind='schedule' AND schedule_id IS NULL AND (due_date IS NOT NULL OR due_odometer_km IS NOT NULL) AND observed_odometer_km IS NULL AND expense_id IS NULL)
 OR (kind='complete' AND schedule_id IS NOT NULL AND due_date IS NULL AND due_odometer_km IS NULL AND observed_odometer_km IS NOT NULL)
 OR (kind='cancel' AND schedule_id IS NOT NULL AND due_date IS NULL AND due_odometer_km IS NULL AND observed_odometer_km IS NULL AND expense_id IS NULL AND char_length(btrim(notes))>0)
 )
);
CREATE INDEX maintenance_agency_history ON public.maintenance_events(agency_id,created_at DESC,id);
CREATE INDEX maintenance_vehicle_history ON public.maintenance_events(agency_id,vehicle_id);
ALTER TABLE public.maintenance_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_events FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.maintenance_events FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.maintenance_events TO authenticated;
GRANT INSERT(agency_id,vehicle_id,request_id,kind,schedule_id,title,due_date,due_odometer_km,observed_odometer_km,provider,notes,expense_id) ON public.maintenance_events TO authenticated;
CREATE POLICY maintenance_read ON public.maintenance_events FOR SELECT TO authenticated
 USING(public.has_agency_role(agency_id,ARRAY['owner','manager']::public.agency_role[]));
CREATE POLICY maintenance_append ON public.maintenance_events FOR INSERT TO authenticated
 WITH CHECK(recorded_by=(SELECT auth.uid()) AND public.has_agency_role(agency_id,ARRAY['owner','manager']::public.agency_role[]));
CREATE FUNCTION kiralis_private.guard_maintenance_event() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_status text; parent public.maintenance_events%ROWTYPE;
BEGIN
 IF auth.uid() IS NULL OR NEW.recorded_by IS DISTINCT FROM auth.uid()
 OR NOT public.has_agency_role(NEW.agency_id,ARRAY['owner','manager']::public.agency_role[]) THEN
 RAISE EXCEPTION 'Maintenance permission denied' USING ERRCODE='42501';
 END IF;
 SELECT status::text INTO v_status FROM public.vehicles WHERE agency_id=NEW.agency_id AND id=NEW.vehicle_id FOR SHARE;
 IF NOT FOUND OR (NEW.kind='schedule' AND v_status='retired') THEN RAISE EXCEPTION 'Vehicle not eligible' USING ERRCODE='23514'; END IF;
 IF NEW.kind<>'schedule' THEN
 SELECT * INTO parent FROM public.maintenance_events WHERE agency_id=NEW.agency_id AND id=NEW.schedule_id AND vehicle_id=NEW.vehicle_id FOR SHARE;
 IF NOT FOUND OR parent.kind<>'schedule' OR NEW.title<>parent.title THEN RAISE EXCEPTION 'Invalid schedule reference' USING ERRCODE='23514'; END IF;
 END IF;
 IF NEW.expense_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.finance_entries WHERE agency_id=NEW.agency_id AND id=NEW.expense_id AND kind='expense') THEN RAISE EXCEPTION 'Only an existing agency expense may be linked' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION kiralis_private.guard_maintenance_event() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER maintenance_guard BEFORE INSERT ON public.maintenance_events FOR EACH ROW EXECUTE FUNCTION kiralis_private.guard_maintenance_event();
CREATE FUNCTION kiralis_private.audit_maintenance_event() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 INSERT INTO public.audit_logs(agency_id,actor_user_id,action,entity_type,entity_id,metadata)
 VALUES(NEW.agency_id,NEW.recorded_by,'maintenance.event_recorded','maintenance_event',NEW.id,
 pg_catalog.jsonb_build_object('kind',NEW.kind,'vehicle_id',NEW.vehicle_id,'schedule_id',NEW.schedule_id,'expense_id',NEW.expense_id));
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION kiralis_private.audit_maintenance_event() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER maintenance_audit AFTER INSERT ON public.maintenance_events FOR EACH ROW EXECUTE FUNCTION kiralis_private.audit_maintenance_event();
COMMIT;
