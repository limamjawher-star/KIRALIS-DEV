'use client';

import React, { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {reservationHref,type ReservationPageData,type ReservationQuery,type ReservationListRow} from '@/lib/reservations/pagination';
import {
  CalendarDays, Check, Clock3, CarFront, Plus, RefreshCw,
  Search, Users, X, ArrowRight, AlertCircle, Loader2,
} from 'lucide-react';
import { useAppPreferences } from '@/components/providers/app-preferences-provider';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Surface } from '@/components/ui/surface';
import { EmptyState } from '@/components/ui/empty-state';
import { AlertBanner } from '@/components/ui/alert-banner';
import type { AgencyRecord, AgencyRole } from '@/lib/agency/types';
import type { ReservationRow, ReservationStatus } from '@/lib/supabase/database.types';
import { formatTndFromMillimes } from '@/lib/currency';
import { agencyLocalTimeToUtc, canTransitionReservation, validateReservationDraft, RESERVATION_STATUSES } from '@/lib/reservations/domain';
import { getReservationCopy } from '@/lib/reservations/copy';
import {addBookingDays,suggestedBookingDates} from '@/lib/reservations/booking-start';

export interface ReservationsWorkspaceProps {
  agency: AgencyRecord;
  role: AgencyRole;
  data:ReservationPageData;
  query:ReservationQuery;
}

interface FormState {
  vehicleId: string; customerId: string;
  pickupAt: string; returnAt: string;
  pickupLocation: string; returnLocation: string; notes: string;
}
interface Quote {
  chargedDays: number;
  subtotalMinor: number;
  depositMinor: number;
  currencyCode: string;
  standardDays: number;
  seasonalDays: number;
}
const EMPTY_FORM: FormState = {
  vehicleId: '', customerId: '', pickupAt: '', returnAt: '',
  pickupLocation: '', returnLocation: '', notes: '',
};

const fieldClass = 'min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 outline-none transition-colors focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-indigo-400';
const labelClass = 'mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300';

export function ReservationsWorkspace({
  agency, role, data, query,
}: ReservationsWorkspaceProps) {
  const router = useRouter();
  const { locale } = useAppPreferences();
  const copy = getReservationCopy(locale);
  const {reservations,vehicles,customers,stats,count,page,vehicleOptions,customerOptions}=data;
  const [loadError, setLoadError] = useState<string|null>(null);
  const [feedback, setFeedback] = useState('');
  const [filter, setFilter] = useState<'all' | ReservationStatus>(query.status);
  const [search, setSearch] = useState(query.search);
  const [vehicleSearch,setVehicleSearch]=useState(query.vehicleSearch),[customerSearch,setCustomerSearch]=useState(query.customerSearch);
  const [refreshing,startTransition]=useTransition();
  const [open, setOpen] = useState(Boolean(query.openNew&&vehicleOptions.length&&customerOptions.length&&agency.currency_code==='TND'));
  const [form, setForm] = useState<FormState>(()=>({...EMPTY_FORM,...suggestedBookingDates(query.start?.date),vehicleId:query.start?.vehicleId&&vehicleOptions.includes(query.start.vehicleId)?query.start.vehicleId:'',customerId:query.start?.customerId&&customerOptions.includes(query.start.customerId)?query.start.customerId:''}));
  const [vehicleFind,setVehicleFind]=useState(''),[customerFind,setCustomerFind]=useState('');
  const [quote, setQuote] = useState<{ key: string; value: Quote } | null>(null);
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const [changingId, setChangingId] = useState<string | null>(null);
  const requestId = useRef(0);
  const creatingRef = useRef(false);
  const quoteRequest = useRef<AbortController | null>(null);
  const transitionLock = useRef(false);
  useEffect(() => () => { quoteRequest.current?.abort(); }, []);
  const firstField = useRef<HTMLSelectElement>(null);
  const bookingPanel=useRef<HTMLElement>(null);
  const previousFocus=useRef<HTMLElement|null>(null);

  const eligibleVehicles = useMemo(
    () => vehicles.filter(v => vehicleOptions.includes(v.id) && v.status !== 'maintenance' && v.status !== 'retired'),
    [vehicles,vehicleOptions]
  );
  const vehiclesById = useMemo(() => new Map(vehicles.map(v => [v.id, v])), [vehicles]);
  const customersById = useMemo(() => new Map(customers.map(c => [c.id, c])), [customers]);
  const eligibleCustomers=customers.filter(c=>customerOptions.includes(c.id));
  const customerName = (id: string) => {
    const c = customersById.get(id);
    return c ? c.customer_type === 'corporate' ? c.company_name || c.full_name : c.full_name : '—';
  };
  const vehicleName = (id: string) => {
    const v = vehiclesById.get(id);
    return v ? `${v.brand} ${v.model} · ${v.plate_number}` : '—';
  };

  const visible=reservations;
  const visiblePage={rows:visible,page,pageCount:Math.max(1,Math.ceil(count/25)),first:count?(page-1)*25+1:0,last:Math.min(page*25,count)};
  const summary=stats;
  function navigate(next:ReservationQuery){if(creatingRef.current||transitionLock.current||refreshing||open)return;startTransition(()=>router.push(reservationHref(next)));}
  const intlLocale = locale === 'en' ? 'en-GB' : locale === 'ar' ? 'ar-TN' : 'fr-TN';
  function formatDate(iso: string) {
    try {
      return new Intl.DateTimeFormat(intlLocale, {
        dateStyle: 'medium', timeStyle: 'short', timeZone: agency.timezone || 'Africa/Tunis',
      }).format(new Date(iso));
    } catch { return iso; }
  }
  const quoteKey = JSON.stringify(form);
  const canBook = eligibleVehicles.length > 0 && eligibleCustomers.length > 0 && agency.currency_code === 'TND';

  function invalidateQuote() {
    requestId.current += 1;
    quoteRequest.current?.abort();
    quoteRequest.current = null;
    setQuoteBusy(false);
    setQuote(null);
  }
  function closeBooking() {
    if (creatingRef.current) return;
    invalidateQuote();
    setOpen(false);
  }
  function openBooking() {
    invalidateQuote();
    setForm({ ...EMPTY_FORM });
    setVehicleFind('');setCustomerFind('');
    setModalError('');
    setOpen(true);
  }
  function editForm<K extends keyof FormState>(key: K, value: FormState[K]) {
    if (creatingRef.current) return;
    invalidateQuote();
    setForm(prev => ({ ...prev, [key]: value }));
    setQuote(null);
    setModalError('');
  }
  function buildPayload(): Record<string, string | null> | null {
    if (!form.vehicleId || !form.customerId || !form.pickupAt || !form.returnAt) return null;
    const pickupAt = agencyLocalTimeToUtc(form.pickupAt, agency.timezone || 'Africa/Tunis');
    const returnAt = agencyLocalTimeToUtc(form.returnAt, agency.timezone || 'Africa/Tunis');
    if (!pickupAt || !returnAt) return null;
    return {
      vehicleId: form.vehicleId, customerId: form.customerId, pickupAt, returnAt,
      pickupLocation: form.pickupLocation.trim() || null,
      returnLocation: form.returnLocation.trim() || null,
      notes: form.notes.trim() || null,
    };
  }
  async function calculateQuote() {
    const payload = buildPayload();
    if (!payload) { setModalError(copy.fromNow); return; }
    if (creatingRef.current || quoteRequest.current) return;
    const validated = validateReservationDraft(payload, agency.timezone || 'Africa/Tunis');
    if (!validated.valid) { setModalError(validated.error); return; }
    const myId = ++requestId.current;
    const controller = new AbortController();
    quoteRequest.current = controller;
    const key = quoteKey;
    setQuote(null);
    setModalError('');
    setQuoteBusy(true);
    try {
      const response = await fetch('/api/reservations/quote', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-expected-agency-id': agency.id },
        body: JSON.stringify(payload), signal: controller.signal, cache: 'no-store',
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean; quote?: Quote; error?: string;
      } | null;
      if (myId !== requestId.current) return;
      if (!response.ok || !data?.ok || !data.quote) {
        setModalError(data?.error || copy.actionError);
        return;
      }
      setQuote({ key, value: data.quote });
    } catch {
      if (myId === requestId.current) setModalError(copy.actionError);
    } finally {
      if (myId === requestId.current) { quoteRequest.current = null; setQuoteBusy(false); }
    }
  }
  async function createBooking(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creatingRef.current || saving || !quote || quote.key !== quoteKey) { setModalError(copy.quoteFirst); return; }
    const payload = buildPayload();
    if (!payload) { setModalError(copy.fromNow); return; }
    creatingRef.current = true;
    setSaving(true);
    setModalError('');
    try {
      const response = await fetch('/api/reservations', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-expected-agency-id': agency.id },
        body: JSON.stringify({
          ...payload,
          expectedSubtotalMinor: quote.value.subtotalMinor,
          expectedDepositMinor: quote.value.depositMinor,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean; reservation?: ReservationRow; error?: string;
      } | null;
      if (!response.ok || !data?.ok || !data.reservation) {
        setModalError(data?.error || copy.actionError);
        setQuote(null); // A fresh availability check is required.
        return;
      }
      if (data.reservation.agency_id !== agency.id) { setModalError('Active agency changed. Reload before continuing.'); setQuote(null); return; }
      setLoadError(null);
      setFeedback(copy.createSuccess);
      setOpen(false);
      setForm({ ...EMPTY_FORM });
      setQuote(null);
      startTransition(()=>router.refresh());
    } catch { setModalError(copy.actionError); setQuote(null); }
    finally { creatingRef.current = false; setSaving(false); }
  }
  function refresh(){if(!creatingRef.current&&!transitionLock.current&&!refreshing){setLoadError(null);startTransition(()=>router.refresh());}}
  async function changeStatus(reservation: ReservationListRow, next: ReservationStatus) {
    if (transitionLock.current) return;
    if (next === 'cancelled' && !window.confirm(`${copy.cancel} ${reservation.reference_code}?`)) return;
    transitionLock.current = true;
    setChangingId(reservation.id);
    setLoadError(null);
    try {
      const response = await fetch(`/api/reservations/${reservation.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json', 'x-expected-agency-id': agency.id },
        body: JSON.stringify({ status: next }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean; reservation?: ReservationRow; error?: string;
      } | null;
      if (!response.ok || !data?.ok || !data.reservation) {
        setLoadError(data?.error || copy.actionError);
      } else if (data.reservation.agency_id !== agency.id || data.reservation.id !== reservation.id) {
        setLoadError('Unexpected reservation response. Reload before continuing.');
      } else {
        setLoadError(null);
        setFeedback(copy.statusSuccess);
        startTransition(()=>router.refresh());
      }
    } catch { setLoadError(copy.actionError); }
    finally { transitionLock.current = false; setChangingId(null); }
  }

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    previousFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
    document.body.style.overflow = 'hidden';
    const dismiss = (e: KeyboardEvent) => {
      if(e.key==='Tab'&&bookingPanel.current){const elements=Array.from(bookingPanel.current.querySelectorAll<HTMLElement>('button:not([disabled]),select:not([disabled]),input:not([disabled]),textarea:not([disabled]),[href]')).filter(el=>el.getClientRects().length>0);const first=elements[0],last=elements.at(-1);if(first&&last){if(e.shiftKey&&(document.activeElement===first||!bookingPanel.current.contains(document.activeElement))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||!bookingPanel.current.contains(document.activeElement))){e.preventDefault();first.focus();}}}
      if (e.key === 'Escape' && !creatingRef.current) {
        requestId.current += 1;
        quoteRequest.current?.abort(); quoteRequest.current = null;
        setQuoteBusy(false); setQuote(null); setOpen(false);
      }
    };
    document.addEventListener('keydown', dismiss);
    firstField.current?.focus();
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', dismiss);
      previousFocus.current?.focus();
    };
  }, [open]);

  function renderActions(reservation: ReservationListRow) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {RESERVATION_STATUSES.filter(next => canTransitionReservation(reservation.status, next, role)).map(next => (
          <Button key={next} variant={next === 'cancelled' ? 'ghost' : 'secondary'}
            size="xs" disabled={Boolean(changingId)||refreshing} onClick={() => changeStatus(reservation, next)}
            aria-label={`${copy.actions[next] || copy.statuses[next]} · ${reservation.reference_code}`}>
            {changingId === reservation.id
              ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              : next === 'cancelled' ? <X className="h-3.5 w-3.5" aria-hidden="true" />
              : <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />}
            {copy.actions[next] || copy.statuses[next]}
          </Button>
        ))}
      </div>
    );
  }
  const statusColors: Record<ReservationStatus, string> = {
    draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
    pending: 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
    confirmed: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300',
    active: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300',
    completed: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
    cancelled: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
  };
  const badge = (status: ReservationStatus) => (
    <span className={`inline-flex items-center rounded-lg px-2.5 py-1 text-[11px] font-semibold ${statusColors[status]}`}>
      {copy.statuses[status]}
    </span>
  );
  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      <PageHeader title={copy.title} description={copy.description}
        meta={`${agency.name} · ${agency.timezone}`}
        action={<div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={refresh} disabled={refreshing} aria-label={copy.refresh}>
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span className="hidden sm:inline">{copy.refresh}</span>
          </Button>
          <Button variant="primary" onClick={openBooking}
            disabled={!canBook||refreshing||Boolean(changingId)} title={!canBook ? copy.createDisabled : undefined}>
            <Plus className="h-4 w-4" aria-hidden="true" /> {copy.newBooking}
          </Button>
        </div>} />
      {feedback ? <AlertBanner variant="success" onDismiss={() => setFeedback('')} dismissLabel={copy.close}>{feedback}</AlertBanner> : null}
      {loadError ? <AlertBanner variant="error">{loadError}</AlertBanner> : null}
      {!canBook ? <AlertBanner variant="warning">
        {eligibleVehicles.length === 0 ? copy.noVehicle : eligibleCustomers.length === 0 ? copy.noCustomer : copy.noRates}
      </AlertBanner> : null}

      <Surface className="space-y-2 p-4"><p className="text-xs font-semibold">Find booking options</p><div className="flex flex-wrap items-end gap-2"><label className="min-w-0 flex-1 text-xs">Vehicle name or registration<input maxLength={120} className={fieldClass} value={vehicleSearch} onChange={e=>setVehicleSearch(e.target.value)} disabled={refreshing||Boolean(changingId)}/></label><label className="min-w-0 flex-1 text-xs">Customer name or contact<input maxLength={120} className={fieldClass} value={customerSearch} onChange={e=>setCustomerSearch(e.target.value)} disabled={refreshing||Boolean(changingId)}/></label><Button variant="secondary" disabled={refreshing||Boolean(changingId)} onClick={()=>navigate({...query,vehicleSearch:vehicleSearch.trim(),customerSearch:customerSearch.trim()})}>Find</Button><Button variant="ghost" disabled={refreshing||Boolean(changingId)} onClick={()=>{setVehicleSearch('');setCustomerSearch('');navigate({...query,vehicleSearch:'',customerSearch:''});}}>Reset options</Button></div><p className="text-xs text-slate-500">Each booking selector shows up to 100 matching records. Search before opening the booking form.</p></Surface>
      <section className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 lg:grid-cols-4" aria-label={copy.title}>
        {[
          { label: copy.all, value: summary.total, icon: CalendarDays, border: 'border-slate-200 dark:border-slate-800' },
          { label: copy.pending, value: summary.pending, icon: Clock3, border: 'border-amber-200 dark:border-amber-900/50' },
          { label: copy.upcoming, value: summary.confirmed, icon: Check, border: 'border-blue-200 dark:border-blue-900/50' },
          { label: copy.ongoing, value: summary.active, icon: CarFront, border: 'border-emerald-200 dark:border-emerald-900/50' },
        ].map(item => <div key={item.label}
          className={`min-h-[132px] min-w-0 rounded-xl border ${item.border} bg-white p-4 shadow-sm dark:bg-slate-900 sm:p-5`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{item.label}</span>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"><item.icon className="h-4 w-4" aria-hidden="true"/></span>
          </div>
          <p className="mt-3 font-display text-3xl font-bold tabular-nums tracking-tight text-slate-950 dark:text-white">{loadError && reservations.length === 0 ? '—' : item.value}</p>
        </div>)}
      </section>

      <Surface className="min-w-0 overflow-hidden">
        <div className="border-b border-slate-100 px-4 py-4 dark:border-slate-800 sm:px-5"><h2 className="font-display text-base font-semibold">Reservation register</h2></div>
        <div className="flex flex-col gap-3 border-b border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-950/50 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute start-3 top-3.5 h-4 w-4 text-slate-500" aria-hidden="true" />
            <input aria-label={copy.search} placeholder={copy.search} value={search}
              maxLength={120} disabled={refreshing||Boolean(changingId)} onChange={event => setSearch(event.target.value)}
              className={`${fieldClass} ps-10`} />
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="reservation-filter" className="text-xs font-semibold text-slate-600 dark:text-slate-300">{copy.filters}</label>
            <select id="reservation-filter" value={filter}
              disabled={refreshing||Boolean(changingId)} onChange={e => setFilter(e.target.value as typeof filter)}
              className={fieldClass}>
              <option value="all">{copy.all}</option>
              {RESERVATION_STATUSES.map(status => <option key={status} value={status}>{copy.statuses[status]}</option>)}
            </select><Button variant="secondary" disabled={refreshing||Boolean(changingId)} onClick={()=>navigate({...query,page:1,status:filter,search:search.trim()})}>Apply filters</Button>
          </div>
        </div>
        {loadError && reservations.length === 0 ? <p role="status" className="p-8 text-center text-sm text-slate-600 dark:text-slate-300">Reservation data is unavailable. Retry above.</p> : visible.length === 0 ? <EmptyState
          icon={<CalendarDays className="h-5 w-5" aria-hidden="true" />}
          title={stats.total === 0 ? copy.empty : copy.noResults}
          description={stats.total === 0 ? copy.emptyHint : copy.noResults}
          action={canBook && stats.total === 0
            ? <Button variant="primary" onClick={openBooking}><Plus className="h-4 w-4" />{copy.newBooking}</Button>
            : undefined}
        /> : <>
          <div className="hidden overflow-x-auto lg:block">
            <table aria-label="Reservations" className="w-full border-collapse text-start text-sm">
              <thead className="bg-slate-50 text-start text-xs font-semibold text-slate-600 dark:bg-slate-950/50 dark:text-slate-300">
                <tr>{[copy.reference,copy.vehicle,copy.customer,copy.pickup,copy.return,copy.total,copy.status,'Actions'].map((col,i) =>
                  <th key={i} scope="col" className="px-4 py-3 text-start font-semibold">{col}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visiblePage.rows.map(r => <tr key={r.id} className="transition-colors hover:bg-slate-50/75 dark:hover:bg-slate-800/30">
                  <td className="px-4 py-4 font-mono text-xs font-bold text-slate-900 dark:text-white" dir="ltr">{r.reference_code}</td>
                  <td className="max-w-52 px-4 py-4 text-xs font-semibold text-slate-900 dark:text-white">{vehicleName(r.vehicle_id)}</td>
                  <td className="max-w-48 px-4 py-4 text-xs text-slate-700 dark:text-slate-200">{customerName(r.customer_id)}</td>
                  <td className="px-4 py-4 text-xs text-slate-700 dark:text-slate-200">{formatDate(r.pickup_at)}</td>
                  <td className="px-4 py-4 text-xs text-slate-700 dark:text-slate-200">{formatDate(r.return_at)}</td>
                  <td className="px-4 py-4 whitespace-nowrap font-mono text-xs font-semibold tabular-nums text-slate-950 dark:text-white" dir="ltr">{formatTndFromMillimes(r.total_minor, locale)}</td>
                  <td className="px-4 py-4">{badge(r.status)}</td>
                  <td className="px-4 py-4">{renderActions(r)}</td>
                </tr>)}
              </tbody>
            </table>
          </div>
          <div className="grid grid-cols-1 gap-3 bg-slate-50 p-3 md:grid-cols-2 lg:hidden dark:bg-slate-950/50">
            {visiblePage.rows.map(r => <article key={r.id}
              className="min-w-0 rounded-xl border kiralis-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-mono text-sm font-bold text-slate-950 dark:text-white" dir="ltr">{r.reference_code}</p>
                {badge(r.status)}
              </div>
              <div className="mt-3 flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <CarFront className="h-5 w-5" aria-hidden="true"/>
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-950 dark:text-white">{vehicleName(r.vehicle_id)}</p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{customerName(r.customer_id)}</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 border-y border-slate-100 py-3 text-xs dark:border-slate-800">
                <div><span className="text-slate-500 dark:text-slate-400">{copy.pickup}</span>
                  <p className="mt-1 font-semibold text-slate-800 dark:text-white">{formatDate(r.pickup_at)}</p></div>
                <div><span className="text-slate-500 dark:text-slate-400">{copy.return}</span>
                  <p className="mt-1 font-semibold text-slate-800 dark:text-white">{formatDate(r.return_at)}</p></div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span dir="ltr" className="font-mono text-sm font-bold tabular-nums text-slate-950 dark:text-white">{formatTndFromMillimes(r.total_minor, locale)}</span>
                {renderActions(r)}
              </div>
            </article>)}
          </div>
        </>}
        <p className="border-t border-slate-200 bg-slate-50/80 px-4 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
          {visiblePage.first}–{visiblePage.last} of {count} matches · {agency.name}
        </p>
        <nav aria-label="Reservation pagination" className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-4 py-3 text-xs dark:border-slate-800"><Button size="sm" disabled={visiblePage.page <= 1||refreshing||Boolean(changingId)} onClick={()=>navigate({...query,page:visiblePage.page-1})}>Previous</Button><span>{visiblePage.page} / {visiblePage.pageCount}</span><Button size="sm" disabled={visiblePage.page >= visiblePage.pageCount||refreshing||Boolean(changingId)} onClick={()=>navigate({...query,page:visiblePage.page+1})}>Next</Button></nav>
      </Surface>

      {open ? <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        onMouseDown={event => { if (event.target === event.currentTarget) closeBooking(); }}>
        <section ref={bookingPanel} role="dialog" aria-modal="true" aria-labelledby="reservation-create-title"
          className="kiralis-record-dialog flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-2xl dark:border-slate-700 dark:bg-slate-900">
          <div className="kiralis-record-header flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-5 py-5 text-slate-950 dark:border-slate-800 dark:bg-slate-900 dark:text-white sm:px-6">
            <div className="min-w-0">
              <h2 id="reservation-create-title" className="font-display text-xl font-bold tracking-tight text-slate-950 dark:text-white">{copy.formTitle}</h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{copy.formSubtitle}</p>
            </div>
            <button type="button" disabled={saving} onClick={closeBooking}
              aria-label={copy.close} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white focus-visible:ring-2 focus-visible:ring-indigo-400">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <form onSubmit={createBooking} className="kiralis-record-form flex min-h-0 flex-1 flex-col">
            <fieldset disabled={saving} className="kiralis-record-body min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
              {modalError ? <AlertBanner variant="error">{modalError}</AlertBanner> : null}
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--kiralis-surface-subtle)] p-2 text-xs" aria-label="Booking progress">{[['1','Rental details',Boolean(form.vehicleId&&form.customerId&&form.pickupAt&&form.returnAt)],['2','Check quote',quote?.key===quoteKey],['3','Save booking',false]].map(([n,label,done])=><div key={String(n)} className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-2"><span className={'grid h-6 w-6 shrink-0 place-items-center rounded-full font-semibold '+(done?'bg-indigo-700 text-white':'border border-[var(--kiralis-border)]')}>{done?'✓':n}</span><span className="break-words font-medium">{label}</span></div>)}</div><h3 className="font-display text-base font-semibold">Vehicle, customer and rental dates</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="booking-vehicle">{copy.vehicle} *</label>
                  <input aria-label="Filter loaded vehicle options" placeholder="Filter by registration or model" value={vehicleFind} onChange={e=>setVehicleFind(e.target.value)} className={fieldClass+' mb-2'} maxLength={120}/>
                  <select id="booking-vehicle" ref={firstField} required value={form.vehicleId}
                    onChange={e => editForm('vehicleId', e.target.value)} className={fieldClass}>
                    <option value="">—</option>
                    {eligibleVehicles.filter(v=>v.id===form.vehicleId||vehicleName(v.id).toLowerCase().includes(vehicleFind.trim().toLowerCase())).map(v => <option key={v.id} value={v.id}>{v.brand} {v.model} · {v.plate_number}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelClass} htmlFor="booking-customer">{copy.customer} *</label>
                  <input aria-label="Filter loaded customer options" placeholder="Filter by customer name" value={customerFind} onChange={e=>setCustomerFind(e.target.value)} className={fieldClass+' mb-2'} maxLength={120}/>
                  <select id="booking-customer" required value={form.customerId}
                    onChange={e => editForm('customerId', e.target.value)} className={fieldClass}>
                    <option value="">—</option>
                    {eligibleCustomers.filter(c=>c.id===form.customerId||customerName(c.id).toLowerCase().includes(customerFind.trim().toLowerCase())).map(c => <option key={c.id} value={c.id}>
                      {c.customer_type === 'corporate' ? c.company_name || c.full_name : c.full_name}
                    </option>)}
                  </select>
                </div>
                <div>
                  <label className={labelClass} htmlFor="booking-pickup">{copy.pickup} *</label>
                  <input id="booking-pickup" type="datetime-local" dir="ltr" required
                    className={fieldClass} value={form.pickupAt}
                    onChange={e => editForm('pickupAt', e.target.value)} />
                </div>
                <div>
                  <label className={labelClass} htmlFor="booking-return">{copy.return} *</label>
                  <input id="booking-return" type="datetime-local" dir="ltr" required
                    className={fieldClass} value={form.returnAt}
                    onChange={e => editForm('returnAt', e.target.value)} />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs"><span className="font-medium">Quick duration</span>{[1,3,7,14,30].map(days=><Button key={days} size="xs" disabled={!addBookingDays(form.pickupAt.slice(0,10),days)} onClick={()=>{const end=addBookingDays(form.pickupAt.slice(0,10),days);if(end)editForm('returnAt',end+'T'+form.pickupAt.slice(11,16));}}>{days} {days===1?'day':'days'}</Button>)}</div>
              <div className="flex flex-wrap items-center gap-2 rounded-xl bg-blue-50 px-3.5 py-2.5 text-xs text-blue-800 dark:bg-blue-950/30 dark:text-blue-200">
                <Clock3 className="h-4 w-4 shrink-0" aria-hidden="true" />
                {copy.fromNow}: <span dir="ltr" className="font-mono font-semibold">{agency.timezone || 'Africa/Tunis'}</span>
              </div>
              <details className="rounded-xl border border-[var(--kiralis-border)] p-4"><summary className="cursor-pointer font-display text-sm font-semibold">Pickup, return and notes <span className="ml-1 text-xs font-normal text-slate-500">Optional</span></summary><div className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="booking-pickup-place">{copy.pickupPlace}</label>
                  <input id="booking-pickup-place" maxLength={160} value={form.pickupLocation}
                    onChange={e => editForm('pickupLocation', e.target.value)} className={fieldClass} />
                </div>
                <div>
                  <label className={labelClass} htmlFor="booking-return-place">{copy.returnPlace}</label>
                  <input id="booking-return-place" maxLength={160} value={form.returnLocation}
                    onChange={e => editForm('returnLocation', e.target.value)} className={fieldClass} />
                </div>
              </div>
              <div>
                <label className={labelClass} htmlFor="booking-notes">{copy.notes}</label>
                <textarea id="booking-notes" maxLength={1200} rows={2}
                  value={form.notes} onChange={e => editForm('notes', e.target.value)}
                  className={fieldClass} />
              </div>
              </div></details><h3 className="border-t border-slate-200 pt-4 font-display text-base font-semibold dark:border-slate-800">Rental quote</h3>
              {quote?.key === quoteKey ? <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
                <p className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  <Check className="h-4 w-4" aria-hidden="true"/>{copy.quoteSuccess} · {copy.days(quote.value.chargedDays)}
                </p>
                <div className="mt-3 flex flex-wrap items-baseline justify-between gap-3">
                  <div><p className="text-xs text-slate-600 dark:text-slate-300">{copy.total}</p>
                    <p dir="ltr" className="font-mono text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
                      {formatTndFromMillimes(quote.value.subtotalMinor, locale)}
                    </p></div>
                  <div><p className="text-xs text-slate-600 dark:text-slate-300">{copy.deposit}</p>
                    <p dir="ltr" className="font-mono text-base font-semibold text-slate-900 dark:text-white">
                      {formatTndFromMillimes(quote.value.depositMinor, locale)}
                    </p></div>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">{copy.taxNotice}</p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">{copy.pendingNotice}</p>
              </div> : <p className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <AlertCircle className="h-4 w-4" aria-hidden="true"/>{copy.quoteFirst}
              </p>}
            </fieldset>
            <div className="kiralis-record-footer flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-950/70 sm:px-6">
              <Button variant="ghost" onClick={closeBooking} disabled={saving}>{copy.cancel}</Button>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" onClick={calculateQuote} disabled={quoteBusy || saving || !form.vehicleId || !form.customerId || !form.pickupAt || !form.returnAt}>
                  {quoteBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    : <Search className="h-4 w-4" aria-hidden="true" />}
                  {quoteBusy ? copy.calculating : copy.quote}
                </Button>
                <Button variant="primary" type="submit" disabled={saving || quoteBusy || quote?.key !== quoteKey}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    : <Plus className="h-4 w-4" aria-hidden="true" />}
                  {saving ? copy.creating : copy.create}
                </Button>
              </div>
            </div>
          </form>
        </section>
      </div> : null}
    </div>
  );
}
