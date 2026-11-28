
import 'server-only';
import {resolveAuthenticatedAgencyForApi} from '@/lib/vehicles/server';
import {getTodayIsoDateInTimeZone,resolveAgencyTimeZone} from '@/lib/vehicles/compliance';
import {listAgencyReportBookings,listReportFinance} from '@/lib/reports/server';
import {allowedTopic,unavailable,fleetAnswer,dispatchAnswer,documentsAnswer,maintenanceAnswer,financeAnswer,type Topic,type FleetRow,type DispatchRow,type ServiceRow} from './domain';
type Context=Extract<Awaited<ReturnType<typeof resolveAuthenticatedAgencyForApi>>,{ok:true}>;
export async function loadAnswer(ctx:Context,topic:Topic){
 const agency=ctx.activeAgency;const tz=resolveAgencyTimeZone(agency.timezone);const today=getTodayIsoDateInTimeZone(tz);
 if(!allowedTopic(topic,ctx.activeMembership.role))return unavailable(topic,today);
 try{
 if(topic==='finance'||topic==='outstanding'){
 if(agency.currency_code!=='TND')return unavailable(topic,today);
 const [bookings,financial]=await Promise.all([listAgencyReportBookings(agency.id),listReportFinance(agency.id)]);
 if(bookings.error||bookings.limited)return unavailable(topic,today);
 return financeAnswer(topic,financial,bookings.bookings,today,tz);
 }
 if(topic==='dispatch'){
 const r=await ctx.supabase.from('reservations').select('status,pickup_at,return_at',{count:'exact'}).eq('agency_id',agency.id).order('id').limit(1000);
 const rows=(r.data??[]) as DispatchRow[];
 return r.error||r.count===null||r.count!==rows.length?unavailable(topic,today):dispatchAnswer(rows,today,tz);
 }
 // No customer, registration, notes or employee fields are selected.
 const r=await ctx.supabase.from('vehicles').select('id,status,odometer_km,insurance_expires_on,technical_inspection_expires_on,vignette_expires_on',{count:'exact'}).eq('agency_id',agency.id).order('id').limit(1000);
 const rows=(r.data??[]) as FleetRow[];
 if(r.error||r.count===null||r.count!==rows.length)return unavailable(topic,today);
 if(topic==='fleet')return fleetAnswer(rows,today);
 if(topic==='documents')return documentsAnswer(rows,today);
 const m=await ctx.supabase.from('maintenance_events').select('id,vehicle_id,kind,schedule_id,due_date,due_odometer_km',{count:'exact'}).eq('agency_id',agency.id).order('id').limit(1000);
 const services=(m.data??[]) as ServiceRow[];
 return m.error||m.count===null||m.count!==services.length?unavailable(topic,today):maintenanceAnswer(services,rows,today);
 }catch{return unavailable(topic,today);}
}
