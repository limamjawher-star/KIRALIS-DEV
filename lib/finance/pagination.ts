import {KINDS,METHODS,type Kind,type FinanceEntry,type FinanceBooking} from './domain';
export type FinanceQuery={page:number;kind:Kind|'all';search:string;bookingSearch:string};
export type PagedEntry=FinanceEntry&{reference_code:string|null};
export type PagedBooking=FinanceBooking&{rental_paid:number;deposit_held:number};
export type FinanceTotals={rental:number;deposit:number;expenses:number;outstanding:number;netCash:number};
export type FinancePageData={entries:PagedEntry[];bookings:PagedBooking[];totals:FinanceTotals;count:number;page:number;error:string|null};
export function parseFinanceQuery(raw:Record<string,unknown>):FinanceQuery{
 const read=(key:string)=>typeof raw[key]==='string'?(raw[key] as string).trim().slice(0,100):'';
 const page=Number(read('page')),kind=read('kind');
 return {page:Number.isSafeInteger(page)&&page>=1&&page<=1000000?page:1,kind:KINDS.includes(kind as Kind)?kind as Kind:'all',search:read('q'),bookingSearch:read('booking')};
}
export function financePageHref(q:FinanceQuery){
 const p=new URLSearchParams({page:String(q.page),kind:q.kind,q:q.search,booking:q.bookingSearch});
 return '/payments?'+p.toString();
}
const isObject=(x:unknown):x is Record<string,unknown>=>Boolean(x&&typeof x==='object'&&!Array.isArray(x));
const safe=(x:unknown):x is number=>typeof x==='number'&&Number.isSafeInteger(x);
const str=(x:unknown):x is string=>typeof x==='string';
export function emptyFinancePage(error:string):FinancePageData{return {entries:[],bookings:[],totals:{rental:0,deposit:0,expenses:0,outstanding:0,netCash:0},count:0,page:1,error};}
export function parseFinancePage(raw:unknown,agencyId:string):FinancePageData|null{
 if(!isObject(raw)||raw.agencyId!==agencyId||!safe(raw.count)||raw.count<0||!safe(raw.page)||raw.page<1||raw.page>Math.max(1,Math.ceil(raw.count/25)))return null;
 if(!Array.isArray(raw.entries)||raw.entries.length!==Math.min(25,Math.max(0,raw.count-(raw.page-1)*25))||!Array.isArray(raw.bookings)||raw.bookings.length>100||!isObject(raw.totals))return null;
 const totals=raw.totals;
 if(!['rental','deposit','expenses','outstanding','netCash'].every(k=>safe(totals[k])))return null;
 if(!raw.entries.every(e=>isObject(e)&&e.agency_id===agencyId&&str(e.id)&&str(e.request_id)&&str(e.created_at)&&str(e.memo)&&e.currency_code==='TND'&&KINDS.includes(e.kind as Kind)&&METHODS.includes(e.method as FinanceEntry['method'])&&safe(e.amount_minor)&&e.amount_minor>0&&(e.reservation_id===null||str(e.reservation_id))&&(e.reference_code===null||str(e.reference_code))))return null;
 if(!raw.bookings.every(b=>isObject(b)&&str(b.id)&&str(b.reference_code)&&str(b.status)&&b.currency_code==='TND'&&safe(b.total_minor)&&safe(b.deposit_minor)&&safe(b.rental_paid)&&safe(b.deposit_held)))return null;
 return {entries:raw.entries as PagedEntry[],bookings:raw.bookings as PagedBooking[],totals:totals as FinanceTotals,count:raw.count,page:raw.page,error:null};
}
