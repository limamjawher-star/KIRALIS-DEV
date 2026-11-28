'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {calendarHref} from '@/lib/operations/calendar';
import { CalendarRange, ChevronLeft, ChevronRight, ArrowUpRight, CarFront, Clock3 } from 'lucide-react';
import type { AgencyRecord } from '@/lib/agency/types';
import type { ReservationRow } from '@/lib/supabase/database.types';
import type { VehicleRecord } from '@/lib/vehicles/types';
import type { CustomerRecord } from '@/lib/customers/types';
import {
  buildMonthGrid, formatMonthHeading, shiftMonth, type MonthCoordinates,
} from '@/lib/calendar';
import { agencyDateForInstant } from '@/lib/reservations/domain';
import { buildDispatchEventIndex, getMonthReservations, type DispatchEventKind } from '@/lib/reservations/calendar';
import { getReservationCopy } from '@/lib/reservations/copy';
import { useAppPreferences } from '@/components/providers/app-preferences-provider';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { AlertBanner } from '@/components/ui/alert-banner';
import { PageHeader } from '@/components/ui/page-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Surface } from '@/components/ui/surface';
import { formatTndFromMillimes, type SupportedLocale } from '@/lib/currency';
import { cn } from '@/lib/utils';

type CalendarViewMode = 'month' | 'list';
type DispatchCopy = {
  pickup: string; return: string; in_use: string; tentative: string;
  openBookings: string; activityLabel: string; eventCount: (n: number) => string;
  noBookings: string;
};
const EN_DISPATCH_COPY: DispatchCopy = {
    pickup: 'Pickup', return: 'Return', in_use: 'In use', tentative: 'Tentative',
    openBookings: 'Open reservations', activityLabel: 'Activities', eventCount: n => `${n} activit${n === 1 ? 'y' : 'ies'}`,
    noBookings: 'No reservations scheduled for this day.',
  };
const DISPATCH_COPY: Record<SupportedLocale, DispatchCopy> = {fr:EN_DISPATCH_COPY,en:EN_DISPATCH_COPY,ar:EN_DISPATCH_COPY};

function parseIsoToMonth(isoDate: string): MonthCoordinates {
  const [year, month] = isoDate.split('-').map(Number);
  return { year, month: month - 1 };
}

export interface CalendarViewProps {
  agency: AgencyRecord;
  reservations: ReservationRow[];
  vehicles: VehicleRecord[];
  customers: CustomerRecord[];
  initialError: string | null;
  limited?: boolean;
  initialCoords:MonthCoordinates;
  initialVehicle:string;
}

export function CalendarView({
  agency, reservations, vehicles, customers, initialError, limited = false,initialCoords,initialVehicle,
}: CalendarViewProps) {
  const { dict, locale } = useAppPreferences();
  const moduleCopy = dict.modules.calendar;
  const bookingCopy = getReservationCopy(locale);
  const copy = DISPATCH_COPY[locale];
  const agencyTimeZone = agency.timezone || 'Africa/Tunis';

  const todayIso = useMemo(() =>
    agencyDateForInstant(new Date().toISOString(), agencyTimeZone) ??
    new Date().toISOString().slice(0, 10), [agencyTimeZone]);
  const router=useRouter();
  const coords=initialCoords;
  const [pending,startTransition]=React.useTransition();
  const [selectedDate, setSelectedDate] = useState(()=>todayIso.startsWith(String(coords.year)+'-'+String(coords.month+1).padStart(2,'0'))?todayIso:String(coords.year)+'-'+String(coords.month+1).padStart(2,'0')+'-01');
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const vehicleFilter=initialVehicle;
  function navigate(next:MonthCoordinates,vehicle:string){if(!pending)startTransition(()=>router.push(calendarHref(next,vehicle)));}
  const [includeTentative, setIncludeTentative] = useState(true);
  const filteredReservations = useMemo(() => reservations.filter(r => (vehicleFilter === 'all' || r.vehicle_id === vehicleFilter) && (includeTentative || (r.status !== 'pending' && r.status !== 'draft'))), [reservations, vehicleFilter, includeTentative]);

  const cells = useMemo(() => buildMonthGrid(coords, todayIso), [coords, todayIso]);
  const indexed = useMemo(
    () => buildDispatchEventIndex(filteredReservations, cells.map(cell => cell.isoDate), agencyTimeZone),
    [filteredReservations, cells, agencyTimeZone]
  );
  const selectedEvents = indexed.get(selectedDate) ?? [];
  const monthReservations = useMemo(
    () => getMonthReservations(filteredReservations, coords.year, coords.month, agencyTimeZone),
    [filteredReservations, coords, agencyTimeZone]
  );
  const monthHeading = useMemo(() => formatMonthHeading(coords, locale), [coords, locale]);
  const vehiclesById = useMemo(() => new Map(vehicles.map(v => [v.id, v])), [vehicles]);
  const customersById = useMemo(() => new Map(customers.map(c => [c.id, c])), [customers]);
  const vehicleName = (id: string) => {
    const v = vehiclesById.get(id);
    return v ? `${v.brand} ${v.model} · ${v.plate_number}` : '—';
  };
  const customerName = (id: string) => {
    const c = customersById.get(id);
    return c ? c.customer_type === 'corporate' ? c.company_name || c.full_name : c.full_name : '—';
  };
  const intlLocale = locale === 'en' ? 'en-GB' : locale === 'ar' ? 'ar-TN' : 'fr-TN';
  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(intlLocale, {
        dateStyle: 'medium', timeStyle: 'short', timeZone: agencyTimeZone,
      }).format(new Date(iso));
    } catch { return iso; }
  };
  const viewOptions = [
    { value: 'month' as const, label: dict.calendar.viewMonth },
    { value: 'list' as const, label: dict.calendar.viewList },
  ];
  const handleToday = () => {
    navigate(parseIsoToMonth(todayIso),vehicleFilter);
    setSelectedDate(todayIso);
  };
  const moveMonth = (delta: number) => {
    const next = shiftMonth(coords, delta);
    navigate(next,vehicleFilter);
  };
  const kindClasses: Record<DispatchEventKind, string> = {
    pickup: 'bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300',
    return: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300',
    in_use: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    tentative: 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        title={moduleCopy.title}
        description={moduleCopy.description}
        meta={`${agency.name} · ${agencyTimeZone}`}
        action={<Link href="/reservations"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-indigo-700 bg-indigo-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
          <CalendarRange className="h-4 w-4" aria-hidden="true"/>
          {copy.openBookings}
          <ArrowUpRight className="h-3.5 w-3.5 rtl:-rotate-90" aria-hidden="true"/>
        </Link>}
      />
      {pending?<p role="status" className="text-xs text-slate-500">Loading calendar…</p>:null}
      {initialError ?} <AlertBanner variant="error">{initialError}</AlertBanner> : null}
      {limited ? <AlertBanner variant="warning">This calendar window exceeds 2,000 matching bookings. Narrow by vehicle; missing activities do not prove availability.</AlertBanner> : null}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <label className="flex min-w-0 items-center gap-2 text-xs font-medium">Vehicle <select aria-label="Filter calendar by vehicle" value={vehicleFilter} disabled={pending} onChange={e => navigate(coords,e.target.value)} className="min-h-11 min-w-0 max-w-[210px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"><option value="all">All vehicles</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.brand} {v.model} · {v.plate_number}</option>)}</select></label>
        <label className="flex items-center gap-2 text-xs font-medium"><input type="checkbox" checked={includeTentative} onChange={e => setIncludeTentative(e.target.checked)} className="h-4 w-4 accent-indigo-600" /> Include tentative bookings</label>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-3">
        <Surface className="min-w-0 overflow-hidden xl:col-span-2">
          <div className="flex flex-col gap-3 border-b border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-950/60 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center overflow-hidden rounded-xl border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900">
                <button type="button" onClick={() => moveMonth(-1)}
                  aria-label={dict.calendar.previousMonth}
                  className="inline-flex h-11 w-11 items-center justify-center text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-200 dark:hover:bg-slate-800">
                  <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true"/>
                </button>
                <button type="button" onClick={() => moveMonth(1)}
                  aria-label={dict.calendar.nextMonth}
                  className="inline-flex h-11 w-11 items-center justify-center border-s border-slate-300 text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true"/>
                </button>
              </div>
              <Button variant="secondary" size="sm" onClick={handleToday}>{dict.calendar.today}</Button>
              <h2 className="ms-1 font-display text-lg font-semibold tracking-tight text-slate-950 dark:text-white">
                {monthHeading}
              </h2>
            </div>
            <SegmentedControl options={viewOptions} value={viewMode}
              onChange={setViewMode} ariaLabel={moduleCopy.title}/>
          </div>

          {viewMode === 'month' ? <div className="p-3 sm:p-5">
            <div className="grid grid-cols-7 border-b border-slate-200 pb-2.5 dark:border-slate-800">
              {dict.calendar.weekdays.map((day, index) => (
                <div key={index} className="text-center text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  {day}
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-7 gap-1 sm:gap-1.5">
              {cells.map(cell => {
                const isSelected = selectedDate === cell.isoDate;
                const events = indexed.get(cell.isoDate) ?? [];
                const hasPickup = events.some(e => e.kind === 'pickup');
                const hasReturn = events.some(e => e.kind === 'return');
                return (
                  <button key={cell.isoDate} type="button"
                    onClick={() => { setSelectedDate(cell.isoDate); if (!cell.inCurrentMonth) navigate(parseIsoToMonth(cell.isoDate),vehicleFilter); }}
                    aria-pressed={isSelected}
                    aria-current={cell.isToday ? "date" : undefined}
                    aria-label={`${cell.isoDate}: ${copy.eventCount(events.length)}`}
                    className={cn(
                      'flex min-h-16 min-w-0 flex-col items-center justify-between rounded-lg border px-0.5 py-2 sm:items-start text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:min-h-[88px] sm:p-2',
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600/20 dark:border-indigo-500 dark:bg-indigo-950/40'
                        : 'border-slate-200 bg-white hover:border-slate-400 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800',
                      !cell.inCurrentMonth && !isSelected && 'bg-slate-50/80 dark:bg-slate-950/50'
                    )}
                  >
                    <span className={cn(
                      'inline-flex h-6 min-w-6 items-center justify-center rounded-md font-mono text-xs tabular-nums',
                      cell.isToday
                        ? 'bg-blue-600 font-bold text-white'
                        : cell.inCurrentMonth ? 'font-semibold text-slate-900 dark:text-white'
                          : 'text-slate-400 dark:text-slate-500'
                    )}>{cell.dayOfMonth}</span>
                    {events.length > 0 ? <span className="flex w-full flex-wrap items-center justify-center gap-1 sm:justify-start">
                      <span className={cn('inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1 font-mono text-[10px] font-bold tabular-nums',
                        isSelected ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-white')}>
                        {events.length}
                      </span>
                      {hasPickup ? <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-blue-600"/> : null}
                      {hasReturn ? <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-600"/> : null}
                    </span> : <span aria-hidden="true" className="h-5"/>}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[11px] font-medium text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-blue-600"/>{copy.pickup}</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-600"/>{copy.return}</span>
              <span className="inline-flex items-center gap-1.5"><span className="inline-flex h-4 min-w-4 items-center justify-center rounded bg-slate-200 px-1 text-[9px] font-bold text-slate-800 dark:bg-slate-700 dark:text-white">N</span>{copy.activityLabel}</span>
            </div>
          </div> : monthReservations.length === 0
            ? <EmptyState icon={<CalendarRange className="h-5 w-5" aria-hidden="true"/>}
                title={moduleCopy.emptyTitle} description={initialError || limited ? 'Calendar data may be incomplete.' : dict.calendar.noScheduledEvents}/>
            : <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {monthReservations.map(res => <Link href={`/reservations?reference=${encodeURIComponent(res.reference_code)}`} key={res.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-slate-800/30 sm:px-5">
                <div className="min-w-0">
                  <p dir="ltr" className="font-mono text-xs font-bold text-slate-950 dark:text-white">{res.reference_code}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200">{vehicleName(res.vehicle_id)}</p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{formatDate(res.pickup_at)} → {formatDate(res.return_at)}</p>
                </div>
                <div className="text-end">
                  <p className="text-[11px] font-semibold text-blue-700 dark:text-blue-300">{bookingCopy.statuses[res.status]}</p>
                  <p dir="ltr" className="mt-1 font-mono text-xs font-bold tabular-nums text-slate-900 dark:text-white">{formatTndFromMillimes(res.total_minor, locale)}</p>
                </div>
              </Link>)}
            </div>
          }
        </Surface>

        <Surface className="min-w-0 overflow-hidden self-start">
          <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-white">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{dict.calendar.selectedDateLabel}</p>
            <p dir="ltr" className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums dark:text-white">{selectedDate}</p>
            <p className="mt-1 text-xs text-slate-300">{copy.eventCount(selectedEvents.length)} · {agencyTimeZone}</p>
          </div>
          {selectedEvents.length === 0 ? <EmptyState
            icon={<CalendarRange className="h-5 w-5" aria-hidden="true"/>}
            title={moduleCopy.emptyTitle} description={initialError || limited ? 'Calendar data may be incomplete.' : copy.noBookings} className="py-9"/>
          : <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {selectedEvents.map((event, index) => <Link
              href={`/reservations?reference=${encodeURIComponent(event.reservation.reference_code)}`}
              key={`${event.reservation.id}-${event.kind}-${index}`}
              className="block px-4 py-3.5 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-slate-800/40 sm:px-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={cn(
                  'inline-flex items-center rounded-lg px-2.5 py-1 text-[11px] font-semibold',
                  kindClasses[event.kind]
                )}>{copy[event.kind]}</span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {bookingCopy.statuses[event.reservation.status]}
                </span>
              </div>
              <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-950 dark:text-white">
                <CarFront className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true"/>
                {vehicleName(event.reservation.vehicle_id)}
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{customerName(event.reservation.customer_id)}</p>
              <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                <Clock3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true"/>
                {event.kind === 'pickup' ? formatDate(event.reservation.pickup_at) :
                  event.kind === 'return' ? formatDate(event.reservation.return_at) :
                  `${formatDate(event.reservation.pickup_at)} → ${formatDate(event.reservation.return_at)}`}
              </div>
            </Link>)}
          </div>}
        </Surface>
      </div>
    </div>
  );
}
