import type { Metadata } from 'next';
import Link from 'next/link';
import { CustomersDirectory } from '@/components/customers/customers-directory';
import { requireActiveAgencyContext } from '@/lib/agency/server';
import {loadCustomerDirectoryPage} from '@/lib/customers/pagination-server';
import {parseCustomerDirectoryQuery} from '@/lib/customers/pagination';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Customers — KIRALIS'};
export default async function CustomersPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {activeAgency,activeMembership}=await requireActiveAgencyContext();
 const query=parseCustomerDirectoryQuery(await searchParams);
 const data=await loadCustomerDirectoryPage(activeAgency.id,query);
 if(!data)return <section className="space-y-3 rounded-xl border p-5 dark:border-slate-800"><h1 className="text-xl font-semibold">Customers</h1><p role="alert">Customer directory unavailable. Reload or reset filters.</p><Link href="/customers" className="text-sm font-semibold text-indigo-600">Reset directory</Link></section>;
 return <CustomersDirectory key={activeAgency.id+':'+activeMembership.role+':'+JSON.stringify(query)} agency={activeAgency} role={activeMembership.role} data={data} query={query}/>;
}
