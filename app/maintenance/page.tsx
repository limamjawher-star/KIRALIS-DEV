import type { Metadata } from 'next';
import { requireActiveAgencyContext } from '@/lib/agency/server';
import { listAgencyVehicles } from '@/lib/vehicles/server';
import { getTodayIsoDateInTimeZone } from '@/lib/vehicles/compliance';
import { ComplianceView } from '@/components/modules/compliance-view';

export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Vehicle compliance — KIRALIS'};
export default async function CompliancePage(){
  const {activeAgency}=await requireActiveAgencyContext();
  const fleet=await listAgencyVehicles(activeAgency.id);
  return <ComplianceView key={activeAgency.id}
    agency={activeAgency} vehicles={fleet.vehicles} error={fleet.error}
    schemaReady={fleet.complianceSchemaReady}
    today={getTodayIsoDateInTimeZone(activeAgency.timezone)}/>;
}
