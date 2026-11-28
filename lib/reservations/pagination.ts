import {object,safe,uuid} from '@/lib/operations/history';
import type {ReservationRow,ReservationStatus} from '@/lib/supabase/database.types';
import type {VehicleRecord} from '@/lib/vehicles/types';
import type {CustomerRecord} from '@/lib/customers/types';
import {RESERVATION_STATUSES} from './domain';
import {readBookingStart,type BookingStart} from './booking-start';
export type ReservationListRow=Pick<ReservationRow,'id'|'agency_id'|'reference_code'|'vehicle_id'|'customer_id'|'status'|'pickup_at'|'return_at'|'currency_code'|'total_minor'|'deposit_minor'>;
export type ReservationQuery={page:number;status:'all'|ReservationStatus;search:string;vehicleSearch:string;customerSearch:string;start?:BookingStart;openNew?:boolean};
export type ReservationPageData={agencyId:string;page:number;count:number;reservations:ReservationListRow[];vehicles:Pick<VehicleRecord,'id'|'brand'|'model'|'plate_number'|'status'>[];customers:Pick<CustomerRecord,'id'|'customer_type'|'company_name'|'full_name'>[];vehicleOptions:string[];customerOptions:string[];stats:{total:number;pending:number;confirmed:number;active:number}};
export function parseReservationQuery(raw:Record<string,unknown>):ReservationQuery{const n=typeof raw.page==='string'?Number(raw.page):1;const read=(k:string)=>typeof raw[k]==='string'?(raw[k] as string).trim().slice(0,120):'';const status=RESERVATION_STATUSES.find(s=>s===raw.status)??'all';return {page:safe(n)&&n>=1&&n<=1000000?n:1,status,search:read('q')||read('reference'),vehicleSearch:read('vehicle'),customerSearch:read('customer'),...(raw.new==='1'?{start:readBookingStart(raw),openNew:true}:{})};}
export function reservationHref(q:ReservationQuery){return '/reservations?'+new URLSearchParams({page:String(q.page),status:q.status,q:q.search,vehicle:q.vehicleSearch,customer:q.customerSearch}).toString();}
export function parseReservationPage(raw:unknown,agencyId:string):ReservationPageData|null{
 if(!object(raw)||raw.agencyId!==agencyId||!safe(raw.page)||!safe(raw.count)||raw.count<0||raw.page<1||raw.page>Math.max(1,Math.ceil(raw.count/25))||!object(raw.stats))return null;
 const stats=raw.stats;if(!['total','pending','confirmed','active'].every(k=>safe(stats[k])&&Number(stats[k])>=0)||Number(stats.total)<raw.count)return null;
 if(!Array.isArray(raw.reservations)||raw.reservations.length!==Math.min(25,Math.max(0,raw.count-(raw.page-1)*25))||!raw.reservations.every(r=>object(r)&&r.agency_id===agencyId&&uuid(r.id)&&uuid(r.vehicle_id)&&uuid(r.customer_id)&&typeof r.reference_code==='string'&&RESERVATION_STATUSES.includes(r.status as ReservationStatus)&&typeof r.pickup_at==='string'&&typeof r.return_at==='string'&&safe(r.total_minor)&&safe(r.deposit_minor)&&typeof r.currency_code==='string'))return null;
 if(!Array.isArray(raw.vehicles)||!raw.vehicles.every(v=>object(v)&&uuid(v.id)&&typeof v.brand==='string'&&typeof v.model==='string'&&typeof v.plate_number==='string')||!Array.isArray(raw.customers)||!raw.customers.every(c=>object(c)&&uuid(c.id)&&typeof c.full_name==='string')||!Array.isArray(raw.vehicleOptions)||raw.vehicleOptions.length>100||!raw.vehicleOptions.every(uuid)||!Array.isArray(raw.customerOptions)||raw.customerOptions.length>100||!raw.customerOptions.every(uuid))return null;
 return raw as unknown as ReservationPageData;
}
