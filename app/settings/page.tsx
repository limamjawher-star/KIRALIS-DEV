import {KIRALIS_OFFER,trialLabel} from '@/lib/subscription';
import type { Metadata } from 'next';
import { SettingsView } from '@/components/modules/settings-view';
import { requireActiveAgencyContext } from '@/lib/agency/server';
import { AuditHistory } from '@/components/settings/audit-history';
import { listAuditHistory } from '@/lib/team/audit';
import Link from 'next/link';
import {getRegisteredPlatformAdmin} from '@/lib/saas/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Agency settings — KIRALIS',
};

export default async function SettingsPage() {
  const { activeAgency, activeMembership } = await requireActiveAgencyContext();

  const auditAccess=activeMembership.role==='owner'||activeMembership.role==='manager';
  const [audit,platformAdmin]=await Promise.all([auditAccess?listAuditHistory(activeAgency.id):null,getRegisteredPlatformAdmin()]);
  return <div className="space-y-5" key={activeAgency.id+':'+activeMembership.role}>
    <SettingsView agency={activeAgency} role={activeMembership.role}/>
    <section className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"><h2 className="text-sm font-semibold">Account security</h2><p className="mt-1 text-xs text-slate-500">Use the verified-email password recovery flow to change a forgotten password.</p><Link href="/forgot-password" className="mt-3 inline-block text-sm text-indigo-600 underline dark:text-indigo-300">Password recovery</Link></section>
    {activeMembership.role==='owner'?<section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><div><h2 className="font-semibold">Subscription</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{trialLabel} · {KIRALIS_OFFER.monthly} TND/month or {KIRALIS_OFFER.annual} TND/year</p></div><Link href="/settings/subscription" className="inline-flex min-h-11 items-center rounded-lg bg-indigo-700 px-4 text-sm font-semibold text-white hover:bg-indigo-800 focus-visible:ring-2 focus-visible:ring-indigo-500">View plans</Link></section>:null}
    {activeMembership.role==='owner'?<section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><h2 className="font-semibold">Agency resources</h2><div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-indigo-700 dark:text-indigo-300"><Link href="/settings/get-started" className="underline">Getting started</Link><Link href="/settings/support" className="underline">Support center</Link><Link href="/settings/data" className="underline">Data export</Link></div></section>:null}
    {platformAdmin?<section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><h2 className="font-semibold">Platform administration</h2><Link href="/platform-admin" className="mt-2 inline-block text-sm font-semibold text-indigo-700 underline dark:text-indigo-300">Manage subscriptions</Link></section>:null}
    {audit?<AuditHistory {...audit} timezone={activeAgency.timezone}/>:null}
  </div>;
}
