import {object,safe} from './history';
import {agencyReportWindow,type ReportPeriod} from '@/lib/reports/analytics';
import {isValidIsoCalendarDate} from '@/lib/vehicles/compliance';
export const totalsKeys=['rental','deposits','expenses','netCash','depositHeld','outstanding','linkedMaintenance','bookingCount','committedCount','bookedValue'] as const;
export type FinanceSummary=Record<typeof totalsKeys[number],number>&{agencyId:string;start:string;end:string;trend:{month:string;rental:number;expenses:number}[]};
export function financialWindow(params:Record<string,unknown>,today:string){const period:ReportPeriod=params.fp==='year'||params.fp==='quarter'?params.fp:'month';const date=typeof params.fd==='string'&&isValidIsoCalendarDate(params.fd)?params.fd:today;return {period,date,...agencyReportWindow(period,date)};}
export function parseFinanceSummary(raw:unknown,agencyId:string,start:string,end:string):FinanceSummary|null{if(!object(raw)||raw.agencyId!==agencyId||raw.start!==start||raw.end!==end||!totalsKeys.every(k=>safe(raw[k]))||!Array.isArray(raw.trend)||raw.trend.length<1||raw.trend.length>13||!raw.trend.every(r=>object(r)&&typeof r.month==='string'&&/^\d{4}-\d{2}$/.test(r.month)&&safe(r.rental)&&safe(r.expenses)))return null;return raw as unknown as FinanceSummary;}
