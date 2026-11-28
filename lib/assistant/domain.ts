
import {agencyDateForInstant} from '@/lib/reservations/domain';
import {evaluateExpiryDate,diffCalendarDays} from '@/lib/vehicles/compliance';
import {canManageFinance} from '@/lib/finance/domain';
import {formatTndFromMillimes as money} from '@/lib/currency';
import {agencyReportWindow} from '@/lib/reports/analytics';
import {financeReport,type FinancialReportData} from '@/lib/reports/business-intelligence';
import type {ReportBookingRow} from '@/lib/reports/analytics';
export const TOPICS=['fleet','dispatch','documents','maintenance','finance','outstanding'] as const;
export type Topic=typeof TOPICS[number];
export type Answer={topic:Topic;title:string;facts:{label:string;value:string}[];note:string;action:string;href:string;asOf:string;ready:boolean};
export type FleetRow={id:string;status:string;odometer_km:number;insurance_expires_on:string|null;technical_inspection_expires_on:string|null;vignette_expires_on:string|null};
export type DispatchRow={status:string;pickup_at:string;return_at:string};
export type ServiceRow={id:string;vehicle_id:string;kind:string;schedule_id:string|null;due_date:string|null;due_odometer_km:number|null};
export const SUGGESTIONS:Record<Topic,string>={fleet:'What is the current fleet status?',dispatch:'What pickups and returns are scheduled in the next 7 days?',documents:'Which document alerts need attention?',maintenance:'What maintenance is due or overdue?',finance:'How much rental cash was recorded this month?',outstanding:'What are our outstanding rental balances and deposits?'};
export function allowedTopic(topic:Topic,role:string){return ['owner','manager','agent'].includes(role)&&(!['maintenance','finance','outstanding'].includes(topic)||canManageFinance(role));}
export function resolveTopic(question:string):Topic|null{
 const q=question.toLowerCase().trim();
 if(/\b(outstanding|unpaid|balance|balances|deposit|deposits|receivables)\b/.test(q))return 'outstanding';
 if(/\b(revenue|payment|payments|cash|income|expense|expenses|finance|profit|profits|receipts|refund|refunds)\b/.test(q))return 'finance';
 if(/\b(insurance|document|documents|compliance|vignette|road tax|technical inspection)\b/.test(q))return 'documents';
 if(/\b(maintenance|repair|repairs|service|servicing|workshop)\b/.test(q))return 'maintenance';
 if(/\b(booking|bookings|reservation|reservations|pickup|pickups|return|returns|dispatch|calendar|tomorrow)\b/.test(q))return 'dispatch';
 if(/\b(fleet|vehicle|vehicles|car|cars|available|availability)\b/.test(q))return 'fleet';
 return null;
}
export function parseAssistantRequest(raw:unknown):{question:string;topic?:Topic;ai:boolean}|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const x=raw as Record<string,unknown>;
 if(Object.keys(x).some(k=>!['question','topic','ai'].includes(k))||typeof x.question!=='string'||!x.question.trim()||x.question.length>300||typeof x.ai!=='boolean')return null;
 if(x.topic!==undefined&&(typeof x.topic!=='string'||!TOPICS.includes(x.topic as Topic)))return null;
 return {question:x.question.trim(),topic:x.topic as Topic|undefined,ai:x.ai};
}
const names:Record<Topic,string>={fleet:'Current fleet status',dispatch:'Dispatch · next 7 calendar days',documents:'Document expiry alerts',maintenance:'Maintenance due',finance:'Recorded cash · current month',outstanding:'Current outstanding balances'};
const hrefs:Record<Topic,string>={fleet:'/vehicles',dispatch:'/calendar',documents:'/maintenance',maintenance:'/maintenance',finance:'/payments',outstanding:'/payments'};
const fact=(label:string,value:number|string)=>({label,value:String(value)});
export function answer(topic:Topic,asOf:string,facts:Answer['facts'],note:string,action:string,ready=true):Answer{
 return {topic,title:names[topic],facts,note,action,href:hrefs[topic],asOf,ready};
}
export function unavailable(topic:Topic,asOf:string){return answer(topic,asOf,[],'Required records are incomplete, unavailable or invalid. No totals have been inferred.','Open the source module and verify the records.',false);}
export function fleetAnswer(rows:readonly FleetRow[],today:string){
 if(rows.some(r=>!['available','rented','maintenance','retired'].includes(r.status)))return unavailable('fleet',today);
 return answer('fleet',today,[fact('Non-retired vehicles',rows.filter(r=>r.status!=='retired').length),...['available','rented','maintenance','retired'].map(s=>fact(s[0].toUpperCase()+s.slice(1),rows.filter(r=>r.status===s).length))],'Current recorded fleet status, not date-specific booking availability.','Check booking availability before confirming any rental.');
}
export function dispatchAnswer(rows:readonly DispatchRow[],today:string,tz:string){
 const end=new Date(Date.parse(today+'T00:00:00Z')+7*86400000).toISOString().slice(0,10);
 let pickups=0,returns=0,overdue=0,tentative=0;
 for(const r of rows){
 const p=agencyDateForInstant(r.pickup_at,tz),d=agencyDateForInstant(r.return_at,tz);
 if(!p||!d||Date.parse(r.return_at)<=Date.parse(r.pickup_at))return unavailable('dispatch',today);
 if(!['draft','pending','confirmed','active','completed','cancelled'].includes(r.status))return unavailable('dispatch',today);
 if(r.status==='confirmed'&&p>=today&&p<end)pickups++;
 if(['confirmed','active'].includes(r.status)&&d>=today&&d<end)returns++;
 if(r.status==='active'&&d<today)overdue++;
 if(['draft','pending'].includes(r.status)&&p>=today&&p<end)tentative++;
 }
 return answer('dispatch',today,[fact('Confirmed pickups',pickups),fact('Scheduled returns',returns),fact('Active rentals past return date',overdue),fact('Tentative pickups',tentative)],'Agency-local dates: '+today+' through '+end+' (exclusive). Overdue excludes returns due later today; completed and cancelled bookings are excluded.','Review dispatch and verify overdue rentals in the calendar.');
}
export function documentsAnswer(rows:readonly FleetRow[],today:string){
 let expired=0,soon=0,missing=0,affected=0;
 for(const r of rows.filter(v=>v.status!=='retired')){
 const items=[r.insurance_expires_on,r.technical_inspection_expires_on,r.vignette_expires_on].map(d=>evaluateExpiryDate(d,today,30));
 expired+=items.filter(x=>x.status==='expired').length;soon+=items.filter(x=>x.status==='expiring_soon').length;missing+=items.filter(x=>x.status==='not_provided').length;
 if(items.some(x=>x.status!=='valid'))affected++;
 }
 return answer('documents',today,[fact('Expired documents',expired),fact('Expiring within 30 days',soon),fact('Missing or invalid dates',missing),fact('Vehicles requiring review',affected)],'Based on recorded expiry dates for non-retired vehicles; not a legal compliance certification.','Review and verify document details before dispatch.');
}
export function maintenanceAnswer(rows:readonly ServiceRow[],fleet:readonly FleetRow[],today:string){
 const byId=new Map(fleet.map(v=>[v.id,v]));const closed=new Set(rows.filter(r=>r.kind==='complete'||r.kind==='cancel').map(r=>r.schedule_id));
 let due=0,overdue=0,scheduled=0,unknown=0;
 for(const s of rows.filter(r=>r.kind==='schedule'&&!closed.has(r.id))){
 const v=byId.get(s.vehicle_id);if(!v)return unavailable('maintenance',today);
 const day=s.due_date?diffCalendarDays(today,s.due_date):null;
 const km=s.due_odometer_km===null?null:s.due_odometer_km-v.odometer_km;
 if((day!==null&&day<0)||(km!==null&&km<0))overdue++;
 else if(day===0||km===0)due++;
 else if(day===null&&km===null)unknown++;
 else scheduled++;
 }
 return answer('maintenance',today,[fact('Overdue schedules',overdue),fact('Due schedules',due),fact('Other open schedules',scheduled),fact('Missing due targets',unknown)],'Uses recorded odometers and agency-local date. A schedule does not block a booking automatically.','Review overdue services and update vehicle status separately if needed.');
}
export function financeAnswer(topic:'finance'|'outstanding',data:FinancialReportData,bookings:readonly ReportBookingRow[],today:string,tz:string){
 if(!data.ledgerReady||bookings.some(b=>b.currency_code!=='TND'))return unavailable(topic,today);
 try{
 const w=agencyReportWindow('month',today);const s=financeReport(data,bookings,w.startDate,w.endDateExclusive,tz);
 if(topic==='outstanding')return answer(topic,today,[fact('Outstanding rental balance',money(s.outstanding)),fact('Refundable deposits held',money(s.depositHeld))],'All loaded history; outstanding excludes draft, pending and cancelled bookings. Deposits are liabilities.','Review actual payment records and reconcile balances.');
 return answer(topic,today,[fact('Net rental receipts',money(s.rental)),fact('Net deposit movement',money(s.deposits)),fact('Recorded expenses',money(s.expenses)),fact('Net recorded cash movement',money(s.netCash))],'Calendar month '+w.startDate+' to '+w.endDateExclusive+' (exclusive); includes recorded transactions by local recording date, not profit or forecast.','Review Payments and Reports before making financial decisions.');
 }catch{return unavailable(topic,today);}
}
