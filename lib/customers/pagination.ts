import {CUSTOMER_SORT_OPTIONS,type CustomerFilterState,type CustomerRecord} from './types';
import type {CustomerSummary} from './validation';
export type CustomerDirectoryQuery=CustomerFilterState&{page:number};
export type CustomerDirectoryData={agencyId:string;page:number;count:number;summary:CustomerSummary;customers:CustomerRecord[]};
const safe=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const obj=(v:unknown):v is Record<string,unknown>=>Boolean(v&&typeof v==='object'&&!Array.isArray(v));
export function parseCustomerDirectoryQuery(raw:Record<string,unknown>):CustomerDirectoryQuery{
 const page=typeof raw.page==='string'?Number(raw.page):1;
 return {page:safe(page)&&page>=1&&page<=1000000?page:1,customerType:raw.type==='individual'||raw.type==='corporate'?raw.type:'all',sortBy:CUSTOMER_SORT_OPTIONS.find(x=>x.value===raw.sort)?.value??'newest',search:typeof raw.q==='string'?raw.q.trim().slice(0,120):''};
}
export function customerDirectoryHref(q:CustomerDirectoryQuery){return '/customers?'+new URLSearchParams({page:String(q.page),type:q.customerType,sort:q.sortBy,q:q.search}).toString();}
export function parseCustomerDirectoryPage(raw:unknown,agencyId:string):CustomerDirectoryData|null{
 if(!obj(raw)||raw.agencyId!==agencyId||!safe(raw.page)||!safe(raw.count)||raw.page<1||raw.page>Math.max(1,Math.ceil(raw.count/25))||!obj(raw.summary)||!Array.isArray(raw.customers))return null;
 const s=raw.summary;
 if(!safe(s.totalCount)||!safe(s.individualCount)||!safe(s.corporateCount)||!safe(s.withEmailCount)||s.totalCount!==s.individualCount+s.corporateCount||s.withEmailCount>s.totalCount||raw.count>s.totalCount)return null;
 if(raw.customers.length!==Math.min(25,Math.max(0,raw.count-(raw.page-1)*25)))return null;
 if(!raw.customers.every(c=>obj(c)&&c.agency_id===agencyId&&(c.customer_type==='individual'||c.customer_type==='corporate')&&['id','full_name','phone','country_code','created_at','updated_at'].every(k=>typeof c[k]==='string')&&['company_name','email','address','city','notes','created_by'].every(k=>c[k]===null||typeof c[k]==='string')&&!('passport_number' in c)&&!('national_id_number' in c)&&!('driver_license_number' in c)))return null;
 return raw as unknown as CustomerDirectoryData;
}
