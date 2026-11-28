export const STATUSES={fleet:['available','rented','maintenance','retired'],reservations:['draft','pending','confirmed','active','completed','cancelled'],contracts:['draft','issued','signed','closed','void'],maintenance:['open','completed','cancelled']} as const;
export type HistoryModule=keyof typeof STATUSES;
export type HistoryQuery={page:number;search:string;status:string};
export type HistoryRow={id:string;reference:string;title:string;status:string;event_at:string;related_id:string};
export type HistoryData={agencyId:string;module:HistoryModule;page:number;count:number;rows:HistoryRow[]};
export const object=(v:unknown):v is Record<string,unknown>=>Boolean(v&&typeof v==='object'&&!Array.isArray(v));
export const safe=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v);
export const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const allowed=(m:HistoryModule,s:string)=>(STATUSES[m] as readonly string[]).includes(s);
export function parseHistoryQuery(raw:Record<string,unknown>,m:HistoryModule):HistoryQuery{const n=typeof raw.page==='string'?Number(raw.page):1;return {page:safe(n)&&n>=1&&n<=1000000?n:1,search:typeof raw.q==='string'?raw.q.trim().slice(0,120):'',status:typeof raw.status==='string'&&allowed(m,raw.status)?raw.status:'all'};}
export function historyHref(route:string,q:HistoryQuery){return route+'?'+new URLSearchParams({history:'1',page:String(q.page),q:q.search,status:q.status}).toString();}
export function parseHistoryData(raw:unknown,agencyId:string,m:HistoryModule):HistoryData|null{
 if(!object(raw)||raw.agencyId!==agencyId||raw.module!==m||!safe(raw.page)||!safe(raw.count)||raw.count<0||raw.page<1||raw.page>Math.max(1,Math.ceil(raw.count/25))||!Array.isArray(raw.rows)||raw.rows.length!==Math.min(25,Math.max(0,raw.count-(raw.page-1)*25)))return null;
 if(!raw.rows.every(x=>object(x)&&uuid(x.id)&&uuid(x.related_id)&&typeof x.reference==='string'&&typeof x.title==='string'&&typeof x.status==='string'&&allowed(m,x.status)&&typeof x.event_at==='string'&&Number.isFinite(Date.parse(x.event_at))))return null;
 return raw as unknown as HistoryData;
}
