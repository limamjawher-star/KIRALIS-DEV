import type {AgencyDashboardStats} from '@/lib/agency/types';
import type {ReportVehicle} from '@/lib/reports/analytics';
import {DASHBOARD_RANGES,DASHBOARD_STATUSES,type CommandCenterAnalytics,type DashboardRange,type DashboardMetric} from './analytics';
export type DashboardQuery={range:DashboardRange;focused:string|null;sort:DashboardMetric;page:number};
export type DashboardPageData={agencyId:string;range:DashboardRange;focused:string|null;page:number;fleetCount:number;moneyReady:boolean;demo:boolean;stats:AgencyDashboardStats;focusVehicle:ReportVehicle|null;upcomingVehicles:ReportVehicle[];analysis:CommandCenterAnalytics};
const metrics=['bookings','bookedValue','rentalDays'] as const;
const fleetStatuses=['available','rented','maintenance','retired'] as const;
const obj=(v:unknown):v is Record<string,unknown>=>Boolean(v&&typeof v==='object'&&!Array.isArray(v));
const safe=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const str=(v:unknown):v is string=>typeof v==='string';
const uuid=(v:unknown):v is string=>str(v)&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const date=(v:unknown)=>str(v)&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v));
const vehicle=(v:unknown):v is ReportVehicle=>obj(v)&&uuid(v.id)&&str(v.brand)&&str(v.model)&&str(v.plate_number)&&fleetStatuses.includes(v.status as typeof fleetStatuses[number]);
const booking=(b:unknown)=>obj(b)&&uuid(b.id)&&uuid(b.vehicle_id)&&str(b.reference_code)&&DASHBOARD_STATUSES.includes(b.status as typeof DASHBOARD_STATUSES[number])&&str(b.pickup_at)&&Number.isFinite(Date.parse(b.pickup_at))&&str(b.return_at)&&Number.isFinite(Date.parse(b.return_at))&&safe(b.total_minor)&&str(b.currency_code);
export function parseDashboardQuery(raw:Record<string,unknown>):DashboardQuery{
 const range=DASHBOARD_RANGES.find(r=>r.id===raw.range)?.id??'30d';
 const sort=metrics.find(s=>s===raw.sort)??'bookings';
 const p=typeof raw.page==='string'?Number(raw.page):1;
 return {range,sort,page:safe(p)&&p>=1&&p<=1000000?p:1,focused:uuid(raw.vehicle)?raw.vehicle:null};
}
export function dashboardHref(q:DashboardQuery){const p=new URLSearchParams({range:q.range,sort:q.sort,page:String(q.page)});if(q.focused)p.set('vehicle',q.focused);return '/?'+p.toString();}
export function parseDashboardPage(raw:unknown,agencyId:string,q:DashboardQuery):DashboardPageData|null{
 if(!obj(raw)||raw.agencyId!==agencyId||raw.range!==q.range||raw.focused!==q.focused||!safe(raw.page)||!safe(raw.fleetCount)||raw.page<1||raw.page>Math.max(1,Math.ceil(raw.fleetCount/25))||typeof raw.moneyReady!=='boolean'||typeof raw.demo!=='boolean'||!obj(raw.stats)||!obj(raw.analysis))return null;
 const stats=raw.stats,a=raw.analysis,r=DASHBOARD_RANGES.find(x=>x.id===q.range)!;
 if(!['vehicleCount','customerCount','reservationCount','activeRentalCount'].every(k=>safe(stats[k]))||stats.vehicleCount!==raw.fleetCount)return null;
 if(!date(a.startDate)||!date(a.endDate)||a.days!==r.days||a.bucketDays!==r.bucket||!Array.isArray(a.labels)||a.labels.length!==Math.ceil(r.days/r.bucket)||!a.labels.every(date))return null;
 for(const field of ['current','previous'] as const){const x=a[field];if(!obj(x)||!metrics.every(k=>{const values=x[k];return Array.isArray(values)&&values.length===Math.ceil(r.days/r.bucket)&&values.every(safe);}))return null;}
 for(const field of ['totals','previousTotals'] as const){const x=a[field];if(!obj(x)||!metrics.every(k=>safe(x[k])))return null;}
 const statuses=a.statusCounts,fleet=a.fleetStatuses;
 if(!obj(statuses)||!DASHBOARD_STATUSES.every(k=>safe(statuses[k]))||!obj(fleet)||!fleetStatuses.every(k=>safe(fleet[k]))||fleetStatuses.reduce((n,k)=>n+Number(fleet[k]),0)!==raw.fleetCount)return null;
 if(!Array.isArray(a.performance)||a.performance.length!==Math.min(25,Math.max(0,raw.fleetCount-(raw.page-1)*25))||!a.performance.every(v=>obj(v)&&vehicle(v.vehicle)&&v.id===v.vehicle.id&&metrics.every(k=>safe(v[k]))))return null;
 if(!Array.isArray(a.upcoming)||a.upcoming.length>6||!a.upcoming.every(booking)||!Array.isArray(a.recent)||a.recent.length>7||!a.recent.every(booking)||!Array.isArray(a.heatmap)||a.heatmap.length!==182||!a.heatmap.every(v=>obj(v)&&date(v.date)&&safe(v.count)))return null;
 if(q.focused===null?raw.focusVehicle!==null:!vehicle(raw.focusVehicle)||raw.focusVehicle.id!==q.focused)return null;
 if(!Array.isArray(raw.upcomingVehicles)||raw.upcomingVehicles.length>6||!raw.upcomingVehicles.every(vehicle))return null;
 return raw as unknown as DashboardPageData;
}
