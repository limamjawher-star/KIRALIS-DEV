import {HistoryRegister,HistoryLink} from '@/components/operations/history-register';

import type {Metadata} from 'next';
import {requireActiveAgencyContext} from '@/lib/agency/server';
import {listAgencyVehicles} from '@/lib/vehicles/server';
import {getTodayIsoDateInTimeZone} from '@/lib/vehicles/compliance';
import {ComplianceView} from '@/components/modules/compliance-view';
import {MaintenanceWorkspace} from '@/components/maintenance/maintenance-workspace';
import {loadMaintenancePage} from '@/lib/maintenance/pagination-server';
import {parseMaintenanceQuery} from '@/lib/maintenance/pagination';
import {canManageFinance} from '@/lib/finance/domain';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Maintenance — KIRALIS'};
export default async function MaintenancePage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {activeAgency,activeMembership}=await requireActiveAgencyContext();
 const params=await searchParams;
 if(params.history==='1'&&canManageFinance(activeMembership.role))return <HistoryRegister agency={activeAgency} module="maintenance" route="/maintenance" params={params}/>;
 const manage=canManageFinance(activeMembership.role);
 const query=parseMaintenanceQuery(params);
 const [fleet,service]=await Promise.all([listAgencyVehicles(activeAgency.id),manage?loadMaintenancePage(activeAgency.id,query):Promise.resolve(null)]);
 const today=getTodayIsoDateInTimeZone(activeAgency.timezone);
 return <div className="space-y-8" key={activeAgency.id+':'+activeMembership.role}>
 {manage?service?<MaintenanceWorkspace key={JSON.stringify(query)} agencyId={activeAgency.id} today={today} data={service} query={query}/>:<p role="alert" className="rounded-lg border p-4 text-sm">Maintenance records unavailable. Reload or reset filters.</p>:<p className="text-sm text-slate-500">Service records and costs are restricted to owners and managers. Document compliance remains available below.</p>}
 {manage?<HistoryLink route="/maintenance"/>:null}
 <ComplianceView agency={activeAgency} vehicles={fleet.vehicles} error={fleet.error} schemaReady={fleet.complianceSchemaReady} today={today}/>
 </div>;
}
