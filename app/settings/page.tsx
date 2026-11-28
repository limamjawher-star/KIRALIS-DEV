import type { Metadata } from 'next';
import { SettingsView } from '@/components/modules/settings-view';
import { requireActiveAgencyContext } from '@/lib/agency/server';
import { AuditHistory } from '@/components/settings/audit-history';
import { listAuditHistory } from '@/lib/team/audit';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Agency settings — KIRALIS',
};

export default async function SettingsPage() {
  const { activeAgency, activeMembership } = await requireActiveAgencyContext();

  const auditAccess=activeMembership.role==='owner'||activeMembership.role==='manager';
  const audit=auditAccess?await listAuditHistory(activeAgency.id):null;
  return <div className="space-y-5" key={activeAgency.id+':'+activeMembership.role}>
    <SettingsView agency={activeAgency} role={activeMembership.role}/>
    <section className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"><h2 className="text-sm font-semibold">Account security</h2><p className="mt-1 text-xs text-slate-500">Use the verified-email password recovery flow to change a forgotten password.</p><Link href="/forgot-password" className="mt-3 inline-block text-sm text-indigo-600 underline dark:text-indigo-300">Password recovery</Link></section>
    {audit?<AuditHistory {...audit} timezone={activeAgency.timezone}/>:null}
  </div>;
}
