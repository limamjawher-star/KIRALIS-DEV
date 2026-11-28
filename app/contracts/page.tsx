import {HistoryRegister,HistoryLink} from '@/components/operations/history-register';
import type { Metadata } from 'next';
import { ContractsWorkspace } from '@/components/contracts/contracts-workspace';
import { requireActiveAgencyContext } from '@/lib/agency/server';
import { listAgencyContractDrafts } from '@/lib/contracts/server';
import { listAgencyHandovers } from '@/lib/handovers/server';
import { listAgencyReservations } from '@/lib/reservations/server';
import { listAgencyVehicles } from '@/lib/vehicles/server';
import { listAgencyCustomers } from '@/lib/customers/server';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Contracts — KIRALIS' };

export default async function ContractsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const { activeAgency, activeMembership } = await requireActiveAgencyContext();
 const params=await searchParams;
 if(params.history==='1')return <HistoryRegister agency={activeAgency} module="contracts" route="/contracts" params={params}/>;
  const [registry, inspections, reservations, fleet, customers] = await Promise.all([
    listAgencyContractDrafts(activeAgency.id),
    listAgencyHandovers(activeAgency.id),
    listAgencyReservations(activeAgency.id),
    listAgencyVehicles(activeAgency.id),
    listAgencyCustomers(activeAgency.id),
  ]);
  return (
    <div className="space-y-4"><HistoryLink route="/contracts"/><ContractsWorkspace
      key={`${activeAgency.id}:${activeMembership.role}`}
      agency={activeAgency}
      role={activeMembership.role}
      initialContracts={registry.contracts}
      initialInspections={inspections.inspections}
      inspectionSchemaReady={inspections.schemaReady}
      inspectionLimited={inspections.limited}
      inspectionError={inspections.error}
      schemaReady={registry.schemaReady}
      limited={registry.limited}
      initialError={registry.error || reservations.error || fleet.error || customers.error}
      reservations={reservations.reservations}
      reservationsLimited={reservations.limited}
      vehicles={fleet.vehicles}
      customers={customers.customers}
    /></div>
  );
}
