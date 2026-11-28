'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertCircle, AlertTriangle, CarFront, Clock3, Search, ShieldCheck } from 'lucide-react';
import type { AgencyRecord } from '@/lib/agency/types';
import type { VehicleRecord } from '@/lib/vehicles/types';
import {
  evaluateVehicleCompliance, type ComplianceStatus,
} from '@/lib/vehicles/compliance';
import { VehicleComplianceBadge } from '@/components/vehicles/vehicle-compliance-badge';
import { PageHeader } from '@/components/ui/page-header';
import { AlertBanner } from '@/components/ui/alert-banner';
import { cn } from '@/lib/utils';

type Filter='all'|'expired'|'expiring_soon'|'not_provided'|'valid';
type Evaluated={
  vehicle:VehicleRecord;status:ComplianceStatus;
  documents:ReturnType<typeof evaluateVehicleCompliance>['items'];
  days:number|null;
};
const FILTERS: Array<{id:Filter;label:string}>=[
  {id:'all',label:'All vehicles'},
  {id:'expired',label:'Expired'},
  {id:'expiring_soon',label:'Due soon'},
  {id:'not_provided',label:'Missing dates'},
  {id:'valid',label:'Up to date'},
];
const PANEL='overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_2px_12px_-7px_rgba(15,23,42,.15)] dark:border-slate-800 dark:bg-[#111827]';
const STATUS_LABELS:Record<ComplianceStatus,string>={
  expired:'Expired',expiring_soon:'Due soon',not_provided:'Missing dates',valid:'Up to date',
};
const DOC_NAMES:Record<string,string>={
  insurance:'Insurance',technical_inspection:'Technical inspection',vignette:'Road tax',
};

export function ComplianceView({agency,vehicles,error,schemaReady,today}:{
  agency:AgencyRecord;vehicles:VehicleRecord[];
  error:string|null;schemaReady:boolean;today:string;
}) {
  const [query,setQuery]=React.useState('');
  const [filter,setFilter]=React.useState<Filter>('all');
  const evaluated=React.useMemo<Evaluated[]>(()=>vehicles.map(vehicle=>{
    // Evaluate dates against a stable agency-local reference day from the server.
    const evalResult=evaluateVehicleCompliance(vehicle,{
      timeZone:agency.timezone,now:new Date(today+'T12:00:00Z'),
    });
    const status=evalResult.overallStatus;
    return {vehicle,status,documents:evalResult.items,
      days:evalResult.mostUrgentItem?.daysRemaining??null};
  }),[vehicles,agency.timezone,today]);
  const counts=React.useMemo(()=>({
    expired:evaluated.filter(x=>x.status==='expired').length,
    expiring_soon:evaluated.filter(x=>x.status==='expiring_soon').length,
    not_provided:evaluated.filter(x=>x.status==='not_provided').length,
  }),[evaluated]);
  const filtered=React.useMemo(()=>{
    const text=query.trim().toLowerCase();
    const rank:Record<ComplianceStatus,number>={
      expired:0,expiring_soon:1,not_provided:2,valid:3,
    };
    return evaluated.filter(x=>(filter==='all'||filter===x.status) &&
      (!text||[`${x.vehicle.brand} ${x.vehicle.model}`,x.vehicle.plate_number]
        .some(y=>y.toLowerCase().includes(text))))
      .sort((a,b)=>rank[a.status]-rank[b.status]||
        (a.days??9999)-(b.days??9999)||a.vehicle.plate_number.localeCompare(b.vehicle.plate_number));
  },[evaluated,query,filter]);
  function formatDate(date:string|null){
    if(!date)return 'Not recorded';
    const parts=date.split('-');
    return parts.length===3?`${parts[2]}/${parts[1]}/${parts[0]}`:date;
  }
  return (
    <section aria-label="Vehicle document compliance" className="min-w-0 space-y-4 pb-8">
      <PageHeader title="Compliance" description="Vehicle documents and upcoming renewal dates."
        action={<Link href="/vehicles"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white hover:bg-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-400">
          <CarFront className="h-4 w-4"/>Open Fleet</Link>}/>
      {error?<AlertBanner variant="error">{error}</AlertBanner>:null}
      {!schemaReady?<AlertBanner variant="warning">Vehicle compliance dates are not yet available. Review Fleet setup.</AlertBanner>:null}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          {id:'expired' as Filter,label:'Expired',value:counts.expired,icon:AlertCircle,tone:'text-rose-600 dark:text-rose-400'},
          {id:'expiring_soon' as Filter,label:'Due soon',value:counts.expiring_soon,icon:Clock3,tone:'text-amber-600 dark:text-amber-400'},
          {id:'not_provided' as Filter,label:'Missing dates',value:counts.not_provided,icon:AlertTriangle,tone:'text-slate-500 dark:text-slate-300'},
        ].map(item=><button type="button" key={item.id}
          onClick={()=>setFilter(filter===item.id?'all':item.id)}
          aria-pressed={filter===item.id}
          className={cn(PANEL,'flex min-h-[115px] flex-col items-start justify-between p-3 text-start transition-colors hover:border-indigo-400 focus-visible:ring-2 focus-visible:ring-indigo-500 sm:p-4',
            filter===item.id&&'border-indigo-500 ring-1 ring-indigo-500')}>
          <div className="flex w-full items-start justify-between gap-1.5">
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">{item.label}</p>
            <item.icon className={cn('h-4 w-4 shrink-0',item.tone)}/>
          </div>
          <p className="font-display text-3xl font-extrabold tabular-nums text-slate-950 dark:text-white">{error||!schemaReady?'—':item.value}</p>
        </button>)}
      </div>
      <section className={PANEL}>
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:px-5 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-950 dark:text-white">Vehicle documents</h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{filtered.length} of {vehicles.length} vehicles</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {FILTERS.map(item=><button type="button" key={item.id}
              onClick={()=>setFilter(item.id)} aria-pressed={filter===item.id}
              className={cn('min-h-9 rounded-full border px-3 text-[11px] font-semibold focus-visible:ring-2 focus-visible:ring-indigo-500',
                filter===item.id?
                  'border-indigo-600 bg-indigo-600 text-white':
                  'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300')}>
              {item.label}
            </button>)}
          </div>
          <label className="relative block">
            <Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-slate-400" aria-hidden="true"/>
            <span className="sr-only">Search vehicles</span>
            <input type="search" value={query} onChange={e=>setQuery(e.target.value)}
              placeholder="Search vehicle or registration…"
              className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 ps-9 pe-3 text-sm text-slate-950 outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"/>
          </label>
        </div>
        {filtered.length===0?<div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
          <ShieldCheck className="h-7 w-7 text-slate-400"/>
          <p className="text-sm font-semibold text-slate-800 dark:text-white">{error||!schemaReady?'Compliance records unavailable':'No vehicles match'}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {vehicles.length?'Change the filter or search.':'Add a vehicle in Fleet to start tracking its documents.'}
          </p>
        </div>:<div className="divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.map(({vehicle,status,documents})=><article key={vehicle.id}
            className="grid gap-3 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto] sm:items-center sm:px-5">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-950 dark:text-white">{vehicle.brand} {vehicle.model}</p>
              <p dir="ltr" className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">{vehicle.plate_number}</p>
              <div className="mt-2"><VehicleComplianceBadge status={status} labelOverride={STATUS_LABELS[status]}/></div>
            </div>
            <dl className="grid gap-2 sm:grid-cols-3">
              {documents.map(doc=><div key={doc.key} className="min-w-0">
                <dt className="text-[10px] text-slate-500 dark:text-slate-400">{DOC_NAMES[doc.key]||doc.key}</dt>
                <dd className={cn('mt-1 text-[11px] font-semibold tabular-nums',
                  doc.status==='expired'?'text-rose-700 dark:text-rose-300':
                  doc.status==='expiring_soon'?'text-amber-700 dark:text-amber-300':'text-slate-800 dark:text-slate-200')}>
                  {formatDate(doc.expiresOn)}
                </dd>
              </div>)}
            </dl>
            <Link href="/vehicles" className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:text-indigo-300">
              Update in Fleet
            </Link>
          </article>)}
        </div>}
      </section>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Based on document dates entered by your staff. Confirm legal requirements with your local authority.
      </p>
    </section>
  );
}
