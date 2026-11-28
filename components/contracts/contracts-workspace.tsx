'use client';

import * as React from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {contractHref,type ContractPageData,type ContractQuery} from '@/lib/contracts/pagination';
import {
  ArrowRight, ArrowUpRight, CalendarCheck2, CarFront, CheckCircle2,
  ClipboardList, FileText, LockKeyhole, Plus, RefreshCw, ShieldCheck,
} from 'lucide-react';
import type { AgencyRecord, AgencyRole } from '@/lib/agency/types';
import type { RentalContractDraft } from '@/lib/contracts/server';
import { HandoverWorkspace } from '@/components/contracts/handover-workspace';
import { useAppPreferences } from '@/components/providers/app-preferences-provider';
import { AlertBanner } from '@/components/ui/alert-banner';
import { cn } from '@/lib/utils';

type ContractCopy = {
  title: string; subtitle: string; privateDraft: string; newDraft: string;
  created: string; potential: string; blocked: string;
  ready: string; existing: string; noExisting: string;
  noReady: string; noReadyHint: string; intro: string; vehicle: string;
  client: string; reference: string; pickup: string; status: string;
  register: string; registerNote: string; migrationMissing: string;
  migrationNote: string; incomplete: string; errorPrefix: string;
  confirmOnly: string; legalNotice: string; refresh: string;
  create: string; saving: string; cancel: string; selectReservation: string;
  existingDraft: string; success: string; agentDenied: string;
  openBookings: string; openFleet: string; empty: string;
};
const EN_TEXT: ContractCopy = {
    title: 'Contracts', subtitle: 'Internal register of rental bookings ready for agreement preparation.',
    privateDraft: 'Internal drafts', newDraft: 'Prepare a draft',
    created: 'Drafts saved', potential: 'Eligible bookings', blocked: 'Pending',
    ready: 'Ready reservations', existing: 'Draft registry', noExisting: 'No saved drafts',
    noReady: 'No eligible reservations', noReadyHint: 'Confirm a reservation first, then return here to prepare its draft.',
    intro: 'Drafts are linked to confirmed, active, or completed bookings in your agency.',
    vehicle: 'Vehicle', client: 'Customer', reference: 'Reference', pickup: 'Pickup',
    status: 'Status', register: 'New private draft', registerNote: 'Only one internal draft is allowed per booking.',
    migrationMissing: 'Contract registry not installed', migrationNote: 'SQL migration 0010 must be reviewed and installed before draft creation. Booking readiness remains available.',
    incomplete: 'Only the latest 500 contract drafts are currently displayed.',
    errorPrefix: 'Unable to read the contract registry.',
    confirmOnly: 'Bookings must be confirmed before a contract draft can be created.',
    legalNotice: 'Internal tracking draft only: no legal agreement has been issued or signed and no payment has been collected.',
    refresh: 'Refresh', create: 'Create draft', saving: 'Saving...', cancel: 'Cancel',
    selectReservation: 'Select reservation', existingDraft: 'Already prepared',
    success: 'Internal draft saved.', agentDenied: 'Only Owners and Managers can create drafts.',
    openBookings: 'Reservations', openFleet: 'Fleet', empty: 'No bookings in this period.',
  };
const TEXT: Record<'fr'|'en'|'ar',ContractCopy> = {fr:EN_TEXT,en:EN_TEXT,ar:EN_TEXT};

export interface ContractsWorkspaceProps {
  agency: AgencyRecord;
  role: AgencyRole;
  data:ContractPageData;
  query:ContractQuery;
}
const PANEL = 'min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_2px_12px_-7px_rgba(15,23,42,.15)] dark:border-slate-800 dark:bg-[#111827]';

export function ContractsWorkspace({
  agency,role,data,query,
}: ContractsWorkspaceProps) {
  const { locale } = useAppPreferences();
  const copy = TEXT[locale];
  const {contracts,reservations,vehicles,customers,stats,contractCount,contractPage,draftOptions}=data;
  const ready=true;
  const router=useRouter();
  const [error,setError]=React.useState<string|null>(null);
  const [success,setSuccess]=React.useState('');
  const [refreshing,startTransition]=React.useTransition();
  const [saving,setSaving]=React.useState(false);
  const savingRef=React.useRef(false);
  const [search,setSearch]=React.useState(query.contractSearch);
  const [candidateSearch,setCandidateSearch]=React.useState(query.candidateSearch);
  function navigate(next:ContractQuery){if(!savingRef.current&&!refreshing)startTransition(()=>router.push(contractHref(next)));}
  const [open, setOpen] = React.useState(false);
  const [selectedId, setSelectedId] = React.useState('');
  const canCreate = ready && (role === 'owner' || role === 'manager');
  const byVehicle = React.useMemo(() => new Map(vehicles.map(v=>[v.id,v])),[vehicles]);
  const byCustomer = React.useMemo(() => new Map(customers.map(c=>[c.id,c])),[customers]);
  const candidates=reservations.filter(r=>draftOptions.includes(r.id));
  const byReservation = React.useMemo(() => new Map(reservations.map(r=>[r.id,r])),[reservations]);
  const vehicleName = (id: string) => {
    const v=byVehicle.get(id);
    return v ? `${v.brand} ${v.model} · ${v.plate_number}` : '—';
  };
  const customerName = (id: string) => {
    const c=byCustomer.get(id);
    return c ? (c.customer_type==='corporate' ? c.company_name||c.full_name : c.full_name) : '—';
  };
  const filtered=contracts;
  const visiblePage={rows:contracts,page:contractPage,pageCount:Math.max(1,Math.ceil(contractCount/25)),first:contractCount?(contractPage-1)*25+1:0,last:Math.min(contractPage*25,contractCount)};
  const intlLocale = locale==='ar'?'ar-TN':locale==='en'?'en-GB':'fr-TN';
  const fmtDate = (iso:string) => {
    try {
      return new Intl.DateTimeFormat(intlLocale,{
        day:'2-digit',month:'short',year:'numeric',
        timeZone:agency.timezone||'Africa/Tunis',
      }).format(new Date(iso));
    } catch { return iso; }
  };

  function refresh(){if(!savingRef.current&&!refreshing){setError(null);startTransition(()=>router.refresh());}}
  async function createDraft(event: React.FormEvent) {
    event.preventDefault();
    if(!canCreate||!selectedId||savingRef.current)return;
    savingRef.current=true;setSaving(true);setError(null);setSuccess('');
    try{
      const response=await fetch('/api/contracts',{
        method:'POST',headers:{'Content-Type':'application/json','x-expected-agency-id':agency.id},
        body:JSON.stringify({reservationId:selectedId}),
      });
      const data=await response.json().catch(()=>null) as {
        ok?:boolean;contract?:RentalContractDraft;error?:string;
      }|null;
      if(!response.ok||!data?.ok||!data.contract) {
        setError(data?.error||copy.errorPrefix);
        return;
      }
      if(data.contract.agency_id!==agency.id||data.contract.reservation_id!==selectedId){setError('Unexpected contract response. Refresh before continuing.');return;}
      startTransition(()=>router.refresh());
      setSelectedId('');setOpen(false);setSuccess(copy.success);
    }catch{setError(copy.errorPrefix);}
    finally{savingRef.current=false;setSaving(false);}
  }

  return (
    <div className="min-w-0 space-y-4 pb-8 sm:space-y-5">
      <section className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/20">
            <FileText className="h-5 w-5" aria-hidden="true"/>
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-300">
              {agency.name} · {copy.privateDraft}
            </p>
            <h1 className="mt-1 font-display text-[30px] font-bold tracking-tight text-slate-950 dark:text-white">
              {copy.title}
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {copy.subtitle}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={refresh} disabled={refreshing}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white">
            <RefreshCw className={cn('h-4 w-4',refreshing?'animate-spin':'')}/>{copy.refresh}
          </button>
          <Link href="/reservations" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500">
            <CalendarCheck2 className="h-4 w-4"/>{copy.openBookings}<ArrowUpRight className="h-3.5 w-3.5"/>
          </Link>
        </div>
      </section>

      {error?<AlertBanner variant="error">{error}</AlertBanner>:null}
      {success?<AlertBanner variant="success">{success}</AlertBanner>:null}
      {!ready&&!error?<AlertBanner variant="warning">
        <strong>{copy.migrationMissing}.</strong> {copy.migrationNote}
      </AlertBanner>:null}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {[
          {id:'drafts',label:copy.created,value:stats.contracts,icon:FileText},
          {id:'eligible',label:copy.potential,value:stats.eligible,icon:CheckCircle2},
          {id:'pending',label:copy.blocked,value:stats.pending,icon:ClipboardList},
        ].map(item=><div key={item.id} className={cn(PANEL,'p-4')}>
          <div className="flex justify-between gap-2">
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">{item.label}</p>
            <item.icon className="h-4 w-4 text-indigo-500"/>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-slate-950 dark:text-white">
            {error?'—':new Intl.NumberFormat(intlLocale).format(item.value)}
          </p>
        </div>)}
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className={PANEL}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">{copy.existing}</h2>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{copy.intro}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-[10.5px] font-semibold text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
              <ShieldCheck className="h-3.5 w-3.5"/>{copy.privateDraft}
            </span>
          </div>
          <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/40"><input type="search" aria-label="Search contract drafts" placeholder="Search contract, booking, vehicle or customer" value={search} maxLength={120} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')navigate({...query,contractSearch:search,contractPage:1});}} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900" /><button type="button" disabled={saving||refreshing} onClick={()=>navigate({...query,contractSearch:search,contractPage:1})} className="mt-2 rounded-md border px-3 py-2 text-xs">Search drafts</button></div>
          {filtered.length===0?<div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
            <FileText className="h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden="true"/>
            <p className="text-sm font-semibold text-slate-700 dark:text-white">{error?'Contract data may be unavailable.':search?'No matching drafts.':copy.noExisting}</p>
            <p className="max-w-sm text-xs text-slate-500 dark:text-slate-400">{ready?copy.registerNote:copy.migrationNote}</p>
          </div>:<div className="divide-y divide-slate-100 dark:divide-slate-800">
            {visiblePage.rows.map(contract=>{
              const booking=byReservation.get(contract.reservation_id);
              return <div key={contract.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <p dir="ltr" className="font-mono text-xs font-bold text-slate-950 dark:text-white">{contract.contract_number}</p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {booking?vehicleName(booking.vehicle_id):'—'} · {booking?customerName(booking.customer_id):'—'}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    {booking?.reference_code||contract.reservation_id.slice(0,8)} · {fmtDate(contract.created_at)}
                  </p>
                </div>
                {booking && ['confirmed','active','completed'].includes(booking.status) ? <Link
                  href={`/contracts/preview/${booking.id}`}
                  className="inline-flex min-h-9 items-center rounded-lg border border-indigo-200 bg-indigo-50 px-3 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300">
                  Print preparation sheet
                </Link> : null}
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true"/>{contract.status==='draft'?copy.privateDraft:contract.status}
                </span>
              </div>;
            })}
          </div>}
          {filtered.length>0?<nav aria-label="Contract pagination" className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-5 py-3 text-xs dark:border-slate-800"><span>{visiblePage.first}–{visiblePage.last} of {contractCount}</span><div className="flex gap-2"><button type="button" disabled={saving||refreshing||visiblePage.page<=1} onClick={()=>navigate({...query,contractPage:visiblePage.page-1})} className="rounded-md border px-3 py-2 disabled:opacity-40">Previous</button><button type="button" disabled={saving||refreshing||visiblePage.page>=visiblePage.pageCount} onClick={()=>navigate({...query,contractPage:visiblePage.page+1})} className="rounded-md border px-3 py-2 disabled:opacity-40">Next</button></div></nav>:null}
        </section>
        <section className={PANEL}>
          <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">{copy.ready}</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{copy.intro}</p>
          </div>
          <div className="space-y-2 border-b p-3 dark:border-slate-800"><label className="text-xs font-semibold">Find eligible bookings for drafts and handovers<input maxLength={120} className="mt-1 w-full rounded-md border bg-transparent p-2" value={candidateSearch} onChange={e=>setCandidateSearch(e.target.value)} /></label><button type="button" disabled={saving||refreshing} onClick={()=>navigate({...query,candidateSearch})} className="rounded-md border px-3 py-2 text-xs">Find bookings</button><p className="text-xs text-slate-500">Up to 100 matching options per action. Search before entering an inspection.</p></div>
          <div className="max-h-[380px] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
            {candidates.length===0?<div className="p-5 text-center">
              <CheckCircle2 className="mx-auto h-6 w-6 text-slate-400"/>
              <p className="mt-2 text-xs font-semibold text-slate-700 dark:text-white">{copy.noReady}</p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{copy.noReadyHint}</p>
            </div> : candidates.slice(0,20).map(booking=><div key={booking.id} className="px-5 py-3">
              <p dir="ltr" className="font-mono text-xs font-semibold text-slate-900 dark:text-white">{booking.reference_code}</p>
              <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                <CarFront className="h-3.5 w-3.5" aria-hidden="true"/>
                {vehicleName(booking.vehicle_id)}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{customerName(booking.customer_id)}</p>
            </div>)}
          </div>
          {!ready?<div className="border-t border-slate-100 px-5 py-4 dark:border-slate-800">
            <p className="text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">{copy.migrationMissing}</p>
          </div>:!canCreate?<div className="border-t border-slate-100 px-5 py-4 dark:border-slate-800">
            <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">{copy.agentDenied}</p>
          </div>:<div className="border-t border-slate-100 p-4 dark:border-slate-800">
            {!open?<button type="button" disabled={candidates.length===0} onClick={()=>setOpen(true)}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-40">
              <Plus className="h-4 w-4"/>{copy.newDraft}
            </button>:<form className="space-y-3" onSubmit={createDraft}>
              <label htmlFor="contract-reservation" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {copy.selectReservation}
              </label>
              <select id="contract-reservation" required disabled={saving} value={selectedId}
                onChange={e=>setSelectedId(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white">
                <option value="">—</option>
                {candidates.map(r=><option key={r.id} value={r.id}>
                  {r.reference_code} · {vehicleName(r.vehicle_id)}
                </option>)}
              </select>
              <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">{copy.registerNote}</p>
              <div className="flex flex-wrap justify-end gap-2">
                <button type="button" disabled={saving} onClick={()=>{setOpen(false);setSelectedId('');}}
                  className="min-h-9 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">{copy.cancel}</button>
                <button type="submit" disabled={!selectedId||saving}
                  className="min-h-9 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white disabled:opacity-40">
                  {saving?copy.saving:copy.create}
                </button>
              </div>
            </form>}
          </div>}
        </section>
      </div>
      <HandoverWorkspace agency={agency} data={data} query={query}/>
      <div className="flex flex-wrap items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
        <LockKeyhole className="h-4 w-4 shrink-0" aria-hidden="true"/>
        <p className="flex-1 leading-relaxed">{copy.legalNotice}</p>
        <Link href="/reservations" className="inline-flex shrink-0 items-center gap-1 font-semibold underline underline-offset-2">{copy.openBookings}<ArrowRight className="h-3 w-3 rtl:rotate-180"/></Link>
      </div>
    </div>
  );
}
