import {HistoryRegister,HistoryLink} from '@/components/operations/history-register';
import type { Metadata } from 'next';
import { ReservationsWorkspace } from '@/components/reservations/reservations-workspace';
import { requireActiveAgencyContext } from '@/lib/agency/server';
import {CUSTOMER_SELECT_COLUMNS,listAgencyCustomers } from '@/lib/customers/server';
import {createSupabaseServerClient} from '@/lib/supabase/server';
import {RESERVATION_SELECT_COLUMNS,listAgencyReservations } from '@/lib/reservations/server';
import {VEHICLE_SELECT_COLUMNS,listAgencyVehicles } from '@/lib/vehicles/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Reservations — KIRALIS',
};

/** Real RLS-scoped agency reservations. Nothing synthetic or hardcoded. */
export default async function ReservationsPage({ searchParams }: { searchParams: Promise<Record<string,string|string[]|undefined>> }) {
  const params=await searchParams;
  const { reference } = params;
  const initialSearch = typeof reference === 'string' ? reference.slice(0, 120) : '';
  const { activeAgency, activeMembership } = await requireActiveAgencyContext();
 if(params.history==='1')return <HistoryRegister agency={activeAgency} module="reservations" route="/reservations" params={params}/>;
  const [reservations, vehicles, customers] = await Promise.all([
    listAgencyReservations(activeAgency.id),
    listAgencyVehicles(activeAgency.id),
    listAgencyCustomers(activeAgency.id),
  ]);
  if(initialSearch){
    try{
      const db=await createSupabaseServerClient();
      const exact=await db.from('reservations').select(RESERVATION_SELECT_COLUMNS).eq('agency_id',activeAgency.id).eq('reference_code',initialSearch).maybeSingle();
      if(exact.error)reservations.error='Unable to load the requested booking.';
      if(exact.data&&!exact.error){
        const row=exact.data as unknown as typeof reservations.reservations[number];
        reservations.reservations=[row,...reservations.reservations.filter(r=>r.id!==row.id)];
        const [vehicle,customer]=await Promise.all([db.from('vehicles').select(VEHICLE_SELECT_COLUMNS).eq('agency_id',activeAgency.id).eq('id',row.vehicle_id).maybeSingle(),db.from('customers').select(CUSTOMER_SELECT_COLUMNS).eq('agency_id',activeAgency.id).eq('id',row.customer_id).maybeSingle()]);
        if(vehicle.data&&!vehicle.error)vehicles.vehicles=[vehicle.data as unknown as typeof vehicles.vehicles[number],...vehicles.vehicles.filter(v=>v.id!==row.vehicle_id)];
        if(customer.data&&!customer.error)customers.customers=[customer.data as unknown as typeof customers.customers[number],...customers.customers.filter(c=>c.id!==row.customer_id)];
      }
    }catch{reservations.error='Unable to load the requested booking.';}
  }
  return (
    <div className="space-y-4"><HistoryLink route="/reservations"/><ReservationsWorkspace
      key={activeAgency.id+':'+initialSearch}
      agency={activeAgency}
      role={activeMembership.role}
      initialReservations={reservations.reservations}
      initialSearch={initialSearch}
      initialLimited={reservations.limited}
      initialVehicles={vehicles.vehicles}
      initialCustomers={customers.customers}
      initialError={reservations.error || vehicles.error || customers.error}
    /></div>
  );
}
