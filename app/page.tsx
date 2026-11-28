import Link from 'next/link';
import type { Metadata } from 'next';
import { DashboardView } from '@/components/modules/dashboard-view';
import { requireActiveAgencyContext } from '@/lib/agency/server';
import {loadDashboardPage} from '@/lib/dashboard/server';
import {parseDashboardQuery} from '@/lib/dashboard/pagination';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Overview — KIRALIS' };
export default async function DashboardPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
 const {activeAgency,activeMembership}=await requireActiveAgencyContext();
 const query=parseDashboardQuery(await searchParams);
 const data=await loadDashboardPage(activeAgency.id,query);
 if(!data)return <section className="space-y-3 rounded-xl border p-5 dark:border-slate-800"><h1 className="text-xl font-semibold">Overview</h1><p role="alert" className="text-sm">Dashboard data unavailable. Reload or reset the filters. No incomplete figures are displayed.</p><Link href="/" className="text-sm font-semibold text-indigo-600">Reset dashboard</Link></section>;
 const stats=data.stats;
 return <div className="space-y-4">{data.demo?<div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"><strong>Demo data</strong> — synthetic rental history and amounts. Do not use this workspace for real accounting or customer operations.</div>:null}{activeMembership.role==='owner'&&(!stats.vehicleCount||!stats.customerCount||!stats.reservationCount)?<section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-900 dark:bg-indigo-950/40"><div><p className="font-semibold">Set up your workspace</p><p className="text-xs text-slate-600 dark:text-slate-300">Follow the first-rental checklist at your own pace.</p></div><Link href="/settings/get-started" className="rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white">Get started</Link></section>:null}<DashboardView key={activeAgency.id} agency={activeAgency} role={activeMembership.role} stats={stats} data={data} query={query}/></div>;
}
