
import {isValidUuid} from '@/lib/agency/types';
import {isValidIsoCalendarDate} from '@/lib/vehicles/compliance';
export type Kind='schedule'|'complete'|'cancel';
export type MaintenanceEvent={id:string;agency_id:string;vehicle_id:string;request_id:string;kind:Kind;schedule_id:string|null;title:string;due_date:string|null;due_odometer_km:number|null;observed_odometer_km:number|null;provider:string;notes:string;expense_id:string|null;created_at:string};
export type Expense={id:string;amount_minor:number;memo:string;created_at:string};
export type Draft={requestId:string;vehicleId:string;kind:Kind;scheduleId:string|null;title:string;dueDate:string|null;dueKm:number|null;observedKm:number|null;provider:string;notes:string;expenseId:string|null};
export const COLUMNS='id,agency_id,vehicle_id,request_id,kind,schedule_id,title,due_date,due_odometer_km,observed_odometer_km,provider,notes,expense_id,created_at';
const keys=['requestId','vehicleId','kind','scheduleId','title','dueDate','dueKm','observedKm','provider','notes','expenseId'];
export function validateMaintenance(raw:unknown):Draft|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const x=raw as Record<string,unknown>;
 if(Object.keys(x).length!==keys.length||Object.keys(x).some(k=>!keys.includes(k)))return null;
 const uuid=(v:unknown)=>typeof v==='string'&&v===v.trim()&&isValidUuid(v);
 const km=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=3000000;
 if(!uuid(x.requestId)||!uuid(x.vehicleId)||typeof x.kind!=='string'||!['schedule','complete','cancel'].includes(x.kind))return null;
 if(typeof x.title!=='string'||x.title.trim().length<3||x.title.length>100||typeof x.provider!=='string'||x.provider.length>120||typeof x.notes!=='string'||x.notes.length>500)return null;
 if(x.dueDate!==null&&(typeof x.dueDate!=='string'||!isValidIsoCalendarDate(x.dueDate)))return null;
 if((x.dueKm!==null&&!km(x.dueKm))||(x.observedKm!==null&&!km(x.observedKm))||(x.expenseId!==null&&!uuid(x.expenseId)))return null;
 if(x.kind==='schedule'){
 if(x.scheduleId!==null||(x.dueDate===null&&x.dueKm===null)||x.observedKm!==null||x.expenseId!==null)return null;
 }else{
 if(!uuid(x.scheduleId)||x.dueDate!==null||x.dueKm!==null)return null;
 if(x.kind==='complete'&&x.observedKm===null)return null;
 if(x.kind==='cancel'&&(x.observedKm!==null||x.expenseId!==null||!x.notes.trim()))return null;
 }
 return {requestId:x.requestId,vehicleId:x.vehicleId,kind:x.kind,scheduleId:x.scheduleId,title:x.title.trim(),dueDate:x.dueDate,dueKm:x.dueKm,observedKm:x.observedKm,provider:x.provider.trim(),notes:x.notes.trim(),expenseId:x.expenseId} as Draft;
}
export function sameMaintenance(e:MaintenanceEvent,d:Draft){return e.request_id===d.requestId&&e.vehicle_id===d.vehicleId&&e.kind===d.kind&&e.schedule_id===d.scheduleId&&e.title===d.title&&e.due_date===d.dueDate&&e.due_odometer_km===d.dueKm&&e.observed_odometer_km===d.observedKm&&e.provider===d.provider&&e.notes===d.notes&&e.expense_id===d.expenseId;}
export function jobsFromEvents(events:readonly MaintenanceEvent[]){
 const resolved=new Map(events.filter(e=>e.kind!=='schedule').map(e=>[e.schedule_id,e]));
 return events.filter(e=>e.kind==='schedule').map(schedule=>({schedule,resolution:resolved.get(schedule.id)??null}));
}
export function dueState(job:ReturnType<typeof jobsFromEvents>[number],today:string,odometer:number|null):'scheduled'|'due'|'overdue'|'completed'|'cancelled'{
 if(job.resolution)return job.resolution.kind==='complete'?'completed':'cancelled';
 const s=job.schedule;
 if((s.due_date!==null&&s.due_date<today)||(s.due_odometer_km!==null&&odometer!==null&&odometer>s.due_odometer_km))return 'overdue';
 if(s.due_date===today||(s.due_odometer_km!==null&&odometer!==null&&odometer===s.due_odometer_km))return 'due';
 return 'scheduled';
}
export function linkedExpenseTotal(events:readonly MaintenanceEvent[],expenses:readonly Expense[]){
 const ids=new Set(events.filter(e=>e.kind==='complete'&&e.expense_id).map(e=>e.expense_id));
 return expenses.filter(e=>ids.has(e.id)).reduce((sum,e)=>sum+e.amount_minor,0);
}
