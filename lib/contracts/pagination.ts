import {object,safe,uuid} from '@/lib/operations/history';
import type {ReservationRow} from '@/lib/supabase/database.types';
import type {VehicleRecord} from '@/lib/vehicles/types';
import type {CustomerRecord} from '@/lib/customers/types';
import type {RentalContractDraft} from './server';
import type {HandoverInspection,InspectionKind} from '@/lib/handovers/domain';
export type ContractQuery={contractPage:number;contractSearch:string;inspectionPage:number;inspectionSearch:string;inspectionKind:'all'|InspectionKind;candidateSearch:string};
export type ContractPageData={agencyId:string;contractPage:number;contractCount:number;inspectionPage:number;inspectionCount:number;contracts:RentalContractDraft[];inspections:HandoverInspection[];paired:HandoverInspection[];reservations:Pick<ReservationRow,'id'|'agency_id'|'reference_code'|'vehicle_id'|'customer_id'|'status'|'pickup_at'|'return_at'>[];vehicles:Pick<VehicleRecord,'id'|'brand'|'model'|'plate_number'|'odometer_km'>[];customers:Pick<CustomerRecord,'id'|'customer_type'|'company_name'|'full_name'>[];draftOptions:string[];pickupOptions:string[];returnOptions:string[];stats:{contracts:number;eligible:number;pending:number}};
export function parseContractQuery(raw:Record<string,unknown>):ContractQuery{const page=(k:string)=>{const n=typeof raw[k]==='string'?Number(raw[k]):1;return safe(n)&&n>=1&&n<=1000000?n:1};const s=(k:string)=>typeof raw[k]==='string'?(raw[k] as string).trim().slice(0,120):'';return {contractPage:page('cp'),contractSearch:s('cq'),inspectionPage:page('hp'),inspectionSearch:s('hq'),inspectionKind:raw.kind==='pickup'||raw.kind==='return'?raw.kind:'all',candidateSearch:s('options')};}
export function contractHref(q:ContractQuery){return '/contracts?'+new URLSearchParams({cp:String(q.contractPage),cq:q.contractSearch,hp:String(q.inspectionPage),hq:q.inspectionSearch,kind:q.inspectionKind,options:q.candidateSearch}).toString();}
const tenant=(v:unknown,a:string)=>object(v)&&v.agency_id===a&&uuid(v.id);
export function parseContractPage(raw:unknown,agencyId:string):ContractPageData|null{
 if(!object(raw)||raw.agencyId!==agencyId||!object(raw.stats))return null;
 for(const [p,c,rows] of [['contractPage','contractCount','contracts'],['inspectionPage','inspectionCount','inspections']]){const n=raw[c],page=raw[p],a=raw[rows];if(!safe(n)||n<0||!safe(page)||page<1||page>Math.max(1,Math.ceil(n/25))||!Array.isArray(a)||a.length!==Math.min(25,Math.max(0,n-(page-1)*25))||!a.every(v=>tenant(v,agencyId)))return null;}
 const stats=raw.stats;if(!['contracts','eligible','pending'].every(k=>safe(stats[k])&&Number(stats[k])>=0))return null;
 for(const k of ['paired','reservations']){const v=raw[k];if(!Array.isArray(v)||!v.every(x=>tenant(x,agencyId)))return null;}
 for(const k of ['vehicles','customers']){const v=raw[k];if(!Array.isArray(v)||!v.every(x=>object(x)&&uuid(x.id)))return null;}
 for(const k of ['draftOptions','pickupOptions','returnOptions']){const v=raw[k];if(!Array.isArray(v)||v.length>100||!v.every(uuid))return null;}
 return raw as unknown as ContractPageData;
}
