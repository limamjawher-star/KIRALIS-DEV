import Link from 'next/link';
import type { Metadata } from 'next';
import { DashboardView } from '@/components/modules/dashboard-view';
import { getAgencyDashboardStats, requireActiveAgencyContext } from '@/lib/agency/server';
import { listAgencyReportBookings } from '@/lib/reports/server';
import { listAgencyVehicles } from '@/lib/vehicles/server';
import { agencyDateForInstant } from '@/lib/reservations/domain';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Overview — KIRALIS' };

export default async function DashboardPage() {
  const { activeAgency, activeMembership } = await requireActiveAgencyContext();
  const [stats, report, fleet] = await Promise.all([
    getAgencyDashboardStats(activeAgency.id),
    listAgencyReportBookings(activeAgency.id),
    listAgencyVehicles(activeAgency.id),
  ]);
  const today = agencyDateForInstant(new Date().toISOString(), activeAgency.timezone || 'Africa/Tunis')
    ?? new Date().toISOString().slice(0, 10);
  return <div className="space-y-4">{fleet.vehicles.some(v=>v.plate_number.startsWith("DEMO-"))||report.bookings.some(b=>b.reference_code.startsWith("DEMO-"))?<div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"><strong>Demo data</strong> — synthetic rental history and amounts. Do not use this workspace for real accounting or customer operations.</div>:null}{activeMembership.role==='owner'&&(!stats.vehicleCount||!stats.customerCount||!stats.reservationCount)?<section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-900 dark:bg-indigo-950/40"><div><p className="font-semibold">Set up your workspace</p><p className="text-xs text-slate-600 dark:text-slate-300">Follow the first-rental checklist at your own pace.</p></div><Link href="/settings/get-started" className="rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white">Get started</Link></section>:null}<DashboardView
    key={activeAgency.id}
    agency={activeAgency}
    role={activeMembership.role}
    stats={stats}
    bookings={report.bookings}
    vehicles={fleet.vehicles}
    partial={report.limited}
    initialError={report.error || fleet.error}
    today={today}
  /></div>;
}
