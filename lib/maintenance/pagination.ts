import {object,safe,uuid} from '@/lib/operations/history';
import type {MaintenanceEvent,Expense} from './domain';
import type {VehicleRecord} from '@/lib/vehicles/types';
export type MaintenanceQuery={page:number;status:string;search:string;optionSearch:string};
type Job={schedule:MaintenanceEvent;resolution:MaintenanceEvent|null};
type Vehicle=Pick<VehicleRecord,'id'|'brand'|'model'|'plate_number'|'status'|'odometer_km'>;
export type MaintenancePageData={agencyId:string;page:number;count:number;jobs:Job[];open:MaintenanceEvent[];expenses:Expense[];costs:Expense[];vehicles:Vehicle[];vehicleOptions:string[];stats:{open:number;due:number;maintenance:number;linked:number}};
const statuses=['all','scheduled','due','overdue','completed','cancelled'];
export function parseMaintenanceQuery(raw:Record<string,unknown>):MaintenanceQuery{const page=typeof raw.page==='string'?Number(raw.page):1;const read=(k:string)=>typeof raw[k]==='string'?(raw[k] as string).trim().slice(0,120):'';return {page:safe(page)&&page>=1&&page<=1000000?page:1,status:statuses.includes(read('status'))?read('status'):'all',search:read('q'),optionSearch:read('options')};}
export function maintenanceHref(q:MaintenanceQuery){return '/maintenance?'+new URLSearchParams({page:String(q.page),status:q.status,q:q.search,options:q.optionSearch}).toString();}
const event=(x:unknown,agencyId:string)=>object(x)&&uuid(x.id)&&x.agency_id===agencyId&&uuid(x.vehicle_id)&&['schedule','complete','cancel'].includes(String(x.kind))&&typeof x.title==='string'&&typeof x.created_at==='string';
const expense=(x:unknown)=>object(x)&&uuid(x.id)&&safe(x.amount_minor)&&x.amount_minor>0&&typeof x.memo==='string'&&typeof x.created_at==='string';
export function parseMaintenancePage(raw:unknown,agencyId:string):MaintenancePageData|null{
 if(!object(raw)||raw.agencyId!==agencyId||!safe(raw.page)||!safe(raw.count)||raw.count<0||raw.page<1||raw.page>Math.max(1,Math.ceil(raw.count/25))||!object(raw.stats))return null;
 const stats=raw.stats;if(!['open','due','maintenance','linked'].every(k=>safe(stats[k])&&Number(stats[k])>=0))return null;
 if(!Array.isArray(raw.jobs)||raw.jobs.length!==Math.min(25,Math.max(0,raw.count-(raw.page-1)*25))||!raw.jobs.every(j=>object(j)&&event(j.schedule,agencyId)&&(j.resolution===null||event(j.resolution,agencyId))))return null;
 if(!Array.isArray(raw.open)||raw.open.length>100||!raw.open.every(e=>event(e,agencyId))||!Array.isArray(raw.expenses)||raw.expenses.length>100||!raw.expenses.every(expense)||!Array.isArray(raw.costs)||raw.costs.length>25||!raw.costs.every(expense))return null;
 if(!Array.isArray(raw.vehicles)||!raw.vehicles.every(v=>object(v)&&uuid(v.id)&&typeof v.brand==='string'&&typeof v.model==='string'&&typeof v.plate_number==='string'&&safe(v.odometer_km))||!Array.isArray(raw.vehicleOptions)||raw.vehicleOptions.length>100||!raw.vehicleOptions.every(uuid))return null;
 return raw as unknown as MaintenancePageData;
}
