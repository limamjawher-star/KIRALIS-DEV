'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, FileText, Printer, ShieldAlert } from 'lucide-react';
import { useAppPreferences } from '@/components/providers/app-preferences-provider';
import type { AgencyRecord } from '@/lib/agency/types';
import type { ReservationRow } from '@/lib/supabase/database.types';
import type { VehicleRecord } from '@/lib/vehicles/types';
import type { CustomerRecord } from '@/lib/customers/types';
import { formatTndFromMillimes } from '@/lib/currency';

type PreviewCopy = {
  overline: string; title: string; draft: string; disclaimer: string;
  liveRecords: string; agency: string; renter: string; vehicle: string;
  rentalDetails: string; summary: string; bookedValue: string; deposit: string;
  currencyNote: string; pickup: string; return: string; plate: string; model: string;
  odometer: string; insurance: string; bookingRef: string; customerPhone: string;
  priceNote: string; print: string; back: string; notSigned: string; notPaid: string;
  pickupPlace: string; returnPlace: string;
};
const EN_COPY: PreviewCopy = {
    overline:'KIRALIS · preparation sheet',title:'Rental summary',draft:'WORKING DOCUMENT',
    disclaimer:'Non-binding preview from current live records. No approved legal terms, electronic signatures or contract issuance are provided.',
    liveRecords:'Current data · no immutable legal snapshot',
    agency:'Agency',renter:'Renter',vehicle:'Vehicle',rentalDetails:'Rental period',
    summary:'Booking and amounts',bookedValue:'Booked total',deposit:'Planned deposit',
    currencyNote:'Booked amounts, not necessarily collected.',
    pickup:'Planned pickup',return:'Planned return',plate:'Registration',model:'Model',
    odometer:'Recorded odometer',insurance:'Insurance expiry',
    bookingRef:'Reservation reference',customerPhone:'Customer phone',
    priceNote:'Taxes and payment terms must be validated against applicable local rules and the eventual legal agreement.',
    print:'Print / save as PDF',back:'Back to contracts',
    notSigned:'Not signed',notPaid:'No payment is certified by this sheet',
    pickupPlace:'Pickup location',returnPlace:'Return location',
  };
const COPY: Record<'fr'|'en'|'ar',PreviewCopy> = {fr:EN_COPY,en:EN_COPY,ar:EN_COPY};

type Props = { agency:AgencyRecord; booking:Pick<ReservationRow, 'id' | 'reference_code' | 'status' | 'vehicle_id' | 'customer_id' | 'pickup_at' | 'return_at' | 'pickup_location' | 'return_location' | 'currency_code' | 'total_minor' | 'deposit_minor'>;
  vehicle:Pick<VehicleRecord, 'brand' | 'model' | 'plate_number' | 'odometer_km' | 'insurance_expires_on'>; customer:Pick<CustomerRecord, 'customer_type' | 'company_name' | 'full_name' | 'phone' | 'email' | 'country_code'>; };
export function RentalAgreementPreview({agency,booking,vehicle,customer}:Props) {
  const {locale}=useAppPreferences();
  const c=COPY[locale];
  const loc=locale==='ar'?'ar-TN':locale==='en'?'en-GB':'fr-TN';
  const date=(value:string)=>{
    try { return new Intl.DateTimeFormat(loc,{dateStyle:'full',timeStyle:'short',timeZone:agency.timezone||'Africa/Tunis'}).format(new Date(value)); }
    catch { return value; }
  };
  const currency=(minor:number)=>booking.currency_code==='TND'
    ?formatTndFromMillimes(minor,locale):'—';
  const recipient=customer.customer_type==='corporate'
    ? customer.company_name||customer.full_name : customer.full_name;
  const row=(label:string,value:React.ReactNode,technical=false)=>(
    <div key={label} className="kiralis-document-row grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-baseline gap-3 border-b border-slate-100 py-2.5 text-sm last:border-b-0">
      <span className="text-slate-500">{label}</span>
      <span dir={technical?'ltr':undefined} className="min-w-0 break-words [overflow-wrap:anywhere] text-end font-semibold text-slate-900">{value||'—'}</span>
    </div>
  );
  return (
    <div className="mx-auto w-full max-w-[950px] space-y-5 pb-12 print:max-w-none print:space-y-0 print:pb-0">
      <style>{`@media print {
        .kiralis-no-print {display:none!important}
        body:has(.kiralis-print-area) .kiralis-shell > :not(.kiralis-shell-content),
        body:has(.kiralis-print-area) .kiralis-shell-content > :not(#main-content) {display:none!important}
        body:has(.kiralis-print-area) .kiralis-shell,
        body:has(.kiralis-print-area) .kiralis-shell-content,
        body:has(.kiralis-print-area) #main-content {display:block!important;min-height:0!important;width:100%!important;max-width:none!important;margin:0!important;padding:0!important;background:white!important}
        .kiralis-print-area header,.kiralis-print-area section,.kiralis-print-area footer,.kiralis-document-row {break-inside:avoid}
        .kiralis-print-area .kiralis-document-grid {grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:5mm!important}
        .kiralis-print-area h1 {font-size:22pt!important}
        .kiralis-print-area .kiralis-document-row {font-size:9pt!important;padding-block:2mm!important}
        .kiralis-print-area .kiralis-document-grid section {break-inside:avoid}
        .kiralis-print-area {overflow:visible!important}
        .kiralis-print-area {border:0!important;box-shadow:none!important;margin:0!important;padding:0!important;max-width:none!important}
        body {background:white!important;color:#111827!important}
        .kiralis-print-area * {print-color-adjust:exact;-webkit-print-color-adjust:exact}
        @page {size:A4;margin:15mm}
      }`}</style>
      <div className="kiralis-no-print flex flex-wrap items-center justify-between gap-3">
        <Link href="/contracts" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">
          <ArrowLeft className="h-4 w-4 rtl:rotate-180"/>{c.back}
        </Link>
        <button type="button" onClick={()=>window.print()}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-400">
          <Printer className="h-4 w-4"/>{c.print}
        </button>
      </div>
      <article className="kiralis-print-area overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 text-slate-950 shadow-[0_12px_40px_-22px_rgba(10,16,32,.4)] sm:p-9">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-indigo-700 pb-5">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[.18em] text-indigo-700">KIRALIS</p>
            <p className="mt-1 text-[11px] text-slate-500">{c.overline}</p>
            <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-slate-950">{c.title}</h1>
            <p className="mt-2 font-mono text-xs text-slate-600" dir="ltr">{booking.reference_code}</p>
          </div>
          <div className="rounded-xl border-2 border-amber-400 bg-amber-50 px-4 py-3 text-center">
            <ShieldAlert className="mx-auto h-5 w-5 text-amber-700"/>
            <p className="mt-1 text-xs font-extrabold uppercase tracking-wider text-amber-900">{c.draft}</p>
            <p className="mt-1 text-[10px] font-semibold text-amber-800">{c.notSigned}</p>
          </div>
        </header>
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-xs leading-relaxed text-amber-900">
          {c.disclaimer}
        </div>
        <div className="kiralis-document-grid mt-7 grid gap-x-7 gap-y-5 sm:grid-cols-2">
          <section className="min-w-0">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <FileText className="h-4 w-4 text-indigo-700"/>{c.agency}
            </h2>
            {row(c.agency,agency.legal_name||agency.name)}
            {row('Email',agency.email)}
            {row('Phone',agency.phone,true)}
            {row('Address', [agency.address,agency.city,agency.country_code].filter(Boolean).join(', '))}
          </section>
          <section className="min-w-0">
            <h2 className="mb-3 text-sm font-extrabold text-slate-900">{c.renter}</h2>
            {row(c.renter,recipient)}
            {row(c.customerPhone,customer.phone,true)}
            {row('Email',customer.email,true)}
            {row('Country',customer.country_code,true)}
          </section>
          <section className="min-w-0">
            <h2 className="mb-3 text-sm font-extrabold text-slate-900">{c.vehicle}</h2>
            {row(c.model,`${vehicle.brand} ${vehicle.model}`)}
            {row(c.plate,vehicle.plate_number,true)}
            {row(c.odometer,`${vehicle.odometer_km} km`,true)}
            {row(c.insurance,vehicle.insurance_expires_on,true)}
          </section>
          <section className="min-w-0">
            <h2 className="mb-3 text-sm font-extrabold text-slate-900">{c.rentalDetails}</h2>
            {row(c.pickup,date(booking.pickup_at))}
            {row(c.return,date(booking.return_at))}
            {row('Agency timezone',agency.timezone||'Africa/Tunis')}
            {row(c.pickupPlace,booking.pickup_location)}
            {row(c.returnPlace,booking.return_location)}
          </section>
        </div>
        <section className="mt-8 overflow-hidden rounded-xl border border-slate-200">
          <h2 className="border-b border-slate-200 bg-slate-50 px-5 py-4 text-sm font-extrabold text-slate-900">{c.summary}</h2>
          <div className="px-5 py-2">
            {row(c.bookingRef,booking.reference_code,true)}
            {row(c.bookedValue,currency(booking.total_minor),true)}
            {row(c.deposit,currency(booking.deposit_minor),true)}
          </div>
          <p className="px-5 pb-4 text-xs text-slate-500">{c.currencyNote}</p>
        </section>
        <footer className="mt-9 border-t border-slate-200 pt-5 text-[11px] leading-relaxed text-slate-500">
          <p>{c.liveRecords}</p><p className="mt-1">{c.priceNote}</p>
          <p className="mt-3 font-semibold text-slate-700">{c.notPaid}</p>
        </footer>
      </article>
    </div>
  );
}
