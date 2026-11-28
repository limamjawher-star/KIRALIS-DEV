import type {Metadata} from 'next';
import Link from 'next/link';
import {ReservationsWorkspace} from '@/components/reservations/reservations-workspace';
import {HistoryRegister,HistoryLink} from '@/components/operations/history-register';
import {requireActiveAgencyContext} from '@/lib/agency/server';
import {loadReservationPage} from '@/lib/reservations/pagination-server';
import {parseReservationQuery} from '@/lib/reservations/pagination';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Reservations — KIRALIS'};
export default async function ReservationsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {activeAgency,activeMembership}=await requireActiveAgencyContext();const params=await searchParams;
 if(params.history==='1')return <HistoryRegister agency={activeAgency} module="reservations" route="/reservations" params={params}/>;
 const query=parseReservationQuery(params);const data=await loadReservationPage(activeAgency.id,query);
 if(!data)return <section className="space-y-3 rounded-xl border p-5 dark:border-slate-800"><h1 className="text-xl font-semibold">Reservations</h1><p role="alert">Reservation data unavailable. No partial counts are shown.</p><Link href="/reservations" className="text-sm font-semibold text-indigo-600">Reset filters</Link></section>;
 return <div className="space-y-4"><HistoryLink route="/reservations"/><ReservationsWorkspace key={activeAgency.id+':'+activeMembership.role+':'+JSON.stringify(query)} agency={activeAgency} role={activeMembership.role} data={data} query={query}/></div>;
}
