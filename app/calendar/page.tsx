import type {Metadata} from 'next';
import {CalendarView} from '@/components/modules/calendar-view';
import {requireActiveAgencyContext} from '@/lib/agency/server';
import {createSupabaseServerClient} from '@/lib/supabase/server';
import {getTodayIsoDateInTimeZone} from '@/lib/vehicles/compliance';
import {calendarBounds,calendarMonth,parseCalendarData,calendarMode,selectedCalendarDate} from '@/lib/operations/calendar';
import {uuid} from '@/lib/operations/history';
import type {ReservationRow} from '@/lib/supabase/database.types';
import type {VehicleRecord} from '@/lib/vehicles/types';
import type {CustomerRecord} from '@/lib/customers/types';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Calendar — KIRALIS'};
export default async function CalendarPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {activeAgency}=await requireActiveAgencyContext();const params=await searchParams;
 const today=getTodayIsoDateInTimeZone(activeAgency.timezone);const coords=calendarMonth(params.month,today);const {start,end}=calendarBounds(coords,today);
 const vehicle=uuid(params.vehicle)?params.vehicle:'all';const mode=calendarMode(params.view);const selected=selectedCalendarDate(params.date,coords,today);
 let data=null;try{const db=await createSupabaseServerClient();const r=await db.rpc('calendar_window',{p_agency_id:activeAgency.id,p_start:start,p_end:end,p_vehicle_id:vehicle==='all'?null:vehicle});if(!r.error)data=parseCalendarData(r.data,activeAgency.id);}catch{/* fail closed */}
 return <CalendarView key={activeAgency.id+':'+coords.year+':'+coords.month+':'+vehicle+':'+mode+':'+selected} agency={activeAgency} reservations={(data?.reservations??[]) as ReservationRow[]} vehicles={(data?.vehicles??[]) as VehicleRecord[]} customers={(data?.customers??[]) as CustomerRecord[]} initialError={data?null:'Calendar data unavailable. Try another month or reset the vehicle filter.'} limited={Boolean(data&&Number(data.count)>2000)} initialCoords={coords} initialVehicle={vehicle} initialMode={mode} initialDate={selected}/>;
}
