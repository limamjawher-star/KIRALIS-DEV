import type { Metadata } from 'next';
import Link from 'next/link';
import {VehiclesWorkspace} from '@/components/vehicles/vehicles-workspace';
import {HistoryRegister,HistoryLink} from '@/components/operations/history-register';
import {requireActiveAgencyContext} from '@/lib/agency/server';
import {loadFleetPage} from '@/lib/vehicles/pagination-server';
import {parseFleetQuery} from '@/lib/vehicles/pagination';
export const dynamic = 'force-dynamic';
export const metadata:Metadata={title:'Fleet — KIRALIS'};
export default async function VehiclesPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {activeAgency,activeMembership}=await requireActiveAgencyContext();const params=await searchParams;
 if(params.history==='1')return <HistoryRegister agency={activeAgency} module="fleet" route="/vehicles" params={params}/>;
 const query=parseFleetQuery(params);const data=await loadFleetPage(activeAgency.id,query);
 if(!data)return <section className="space-y-3 rounded-xl border p-5 dark:border-slate-800"><h1 className="text-xl font-semibold">Fleet</h1><p role="alert">Fleet data unavailable. Reload or reset filters; no incomplete figures are shown.</p><Link href="/vehicles" className="text-sm font-semibold text-indigo-600">Reset filters</Link></section>;
 return <div className="space-y-4"><HistoryLink route="/vehicles"/><VehiclesWorkspace key={activeAgency.id+':'+activeMembership.role+':'+JSON.stringify(query)} agency={activeAgency} role={activeMembership.role} data={data} query={query}/></div>;
}
