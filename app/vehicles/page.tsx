import {HistoryRegister,HistoryLink} from '@/components/operations/history-register';
import type { Metadata } from 'next';
import { VehiclesWorkspace } from '@/components/vehicles/vehicles-workspace';
import { requireActiveAgencyContext } from '@/lib/agency/server';
import { listAgencyVehicles } from '@/lib/vehicles/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Fleet — KIRALIS',
};

export default async function VehiclesPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const { activeAgency, activeMembership } = await requireActiveAgencyContext();
 const params=await searchParams;
 if(params.history==='1')return <HistoryRegister agency={activeAgency} module="fleet" route="/vehicles" params={params}/>;
  const { vehicles, error, complianceSchemaReady, pricingSchemaReady } =
    await listAgencyVehicles(activeAgency.id);

  return (
    <div className="space-y-4"><HistoryLink route="/vehicles"/><VehiclesWorkspace
      key={activeAgency.id}
      agency={activeAgency}
      role={activeMembership.role}
      initialVehicles={vehicles}
      initialError={error}
      initialComplianceSchemaReady={complianceSchemaReady}
      initialPricingSchemaReady={pricingSchemaReady}
    /></div>
  );
}
