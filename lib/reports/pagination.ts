import {object,safe,uuid} from '@/lib/operations/history';
import {financialWindow} from '@/lib/operations/finance-summary';
import {escapeFleetCsvCell} from '@/lib/vehicles/fleet-export';
import type {BookingReportStatus,ReportPeriod} from './analytics';
export type ReportQuery={period:ReportPeriod;date:string;startDate:string;endDateExclusive:string;page:number;search:string;sort:'days'|'name'|'rental'};
export type VehicleReportRow={id:string;brand:string;model:string;plate_number:string;status:string;days:number;coverage:number|null;rental:number|null;maintenance:number|null};
export type OperationalReportData={agencyId:string;start:string;end:string;moneyReady:boolean;financial:boolean;bookingCount:number;committed:number;bookedValue:number|null;bookedDays:number;statuses:Record<BookingReportStatus,number>;activeFleet:number;utilization:number|null;recent:{id:string;reference_code:string;status:BookingReportStatus;pickup_at:string;total_minor:number|null;vehicle:string}[];page:number;count:number;vehicles:VehicleReportRow[]};
export function parseReportQuery(raw:Record<string,unknown>,today:string):ReportQuery{
 const w=financialWindow(raw,today);const n=typeof raw.page==='string'?Number(raw.page):1;
 return {...w,page:safe(n)&&n>=1&&n<=1000000?n:1,search:typeof raw.q==='string'?raw.q.trim().slice(0,120):'',sort:raw.sort==='name'||raw.sort==='rental'?raw.sort:'days'};
}
export function reportHref(q:ReportQuery){return '/reports?'+new URLSearchParams({fp:q.period,fd:q.date,page:String(q.page),q:q.search,sort:q.sort}).toString();}
const nonnegative=(v:unknown)=>safe(v)&&Number(v)>=0;
const percentage=(v:unknown)=>v===null||typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100;
const statuses=['draft','pending','confirmed','active','completed','cancelled'];
export function parseOperationalReport(raw:unknown,a:string,q:ReportQuery):OperationalReportData|null{
 if(!object(raw)||raw.agencyId!==a||raw.start!==q.startDate||raw.end!==q.endDateExclusive||typeof raw.financial!=='boolean'||typeof raw.moneyReady!=='boolean'||raw.financial&&!raw.moneyReady||!object(raw.statuses))return null;
 if(!['bookingCount','committed','bookedDays','activeFleet','count'].every(k=>nonnegative(raw[k]))||!safe(raw.page)||raw.page<1||raw.page>Math.max(1,Math.ceil(Number(raw.count)/25))||!percentage(raw.utilization)||(raw.moneyReady?!nonnegative(raw.bookedValue):raw.bookedValue!==null))return null;
 const status=raw.statuses;if(!statuses.every(s=>nonnegative(status[s]))||statuses.reduce((sum,s)=>sum+Number(status[s]),0)!==raw.bookingCount||Number(raw.committed)>Number(raw.bookingCount))return null;
 if(!Array.isArray(raw.vehicles)||raw.vehicles.length!==Math.min(25,Math.max(0,Number(raw.count)-(raw.page-1)*25))||!raw.vehicles.every(v=>object(v)&&uuid(v.id)&&['brand','model','plate_number','status'].every(k=>typeof v[k]==='string')&&nonnegative(v.days)&&percentage(v.coverage)&&(raw.financial?safe(v.rental)&&nonnegative(v.maintenance):v.rental===null&&v.maintenance===null)))return null;
 if(!Array.isArray(raw.recent)||raw.recent.length!==Math.min(8,Number(raw.bookingCount))||!raw.recent.every(v=>object(v)&&uuid(v.id)&&typeof v.reference_code==='string'&&typeof v.vehicle==='string'&&typeof v.pickup_at==='string'&&statuses.includes(String(v.status))&&(raw.moneyReady?nonnegative(v.total_minor):v.total_minor===null)))return null;
 return raw as unknown as OperationalReportData;
}
export function reportPageCsv(d:OperationalReportData){const amount=(n:number)=>(n/1000).toFixed(3);const header=['Period start','Period end (exclusive)','Vehicle','Registration','Scheduled days','Scheduled coverage (%)',...(d.financial?['Net rental receipts (TND)','Linked maintenance (TND)','Receipts less linked costs (TND)']:[])];const rows=d.vehicles.map(v=>[d.start,d.end,v.brand+' '+v.model,v.plate_number,v.days,v.coverage===null?'':v.coverage.toFixed(1),...(d.financial?[amount(v.rental??0),amount(v.maintenance??0),amount((v.rental??0)-(v.maintenance??0))]:[])]);return '\uFEFF'+[header,...rows].map(row=>row.map(escapeFleetCsvCell).join(',')).join('\r\n')+'\r\n';}
