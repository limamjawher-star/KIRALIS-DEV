import type {Metadata} from 'next';
import Link from 'next/link';
import {ContractsWorkspace} from '@/components/contracts/contracts-workspace';
import {requireActiveAgencyContext} from '@/lib/agency/server';
import {parseContractQuery} from '@/lib/contracts/pagination';
import {loadContractPage} from '@/lib/contracts/pagination-server';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Contracts — KIRALIS'};
export default async function ContractsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {activeAgency,activeMembership}=await requireActiveAgencyContext();
 const query=parseContractQuery(await searchParams),data=await loadContractPage(activeAgency.id,query);
 if(!data)return <section className="space-y-3 rounded-xl border p-5 dark:border-slate-800"><h1 className="text-xl font-semibold">Contracts</h1><p role="alert">Contract and inspection data unavailable. No incomplete figures are displayed.</p><Link href="/contracts" className="text-sm text-indigo-600">Reset filters</Link></section>;
 return <ContractsWorkspace key={activeAgency.id+':'+activeMembership.role+':'+JSON.stringify(query)} agency={activeAgency} role={activeMembership.role} data={data} query={query}/>;
}
