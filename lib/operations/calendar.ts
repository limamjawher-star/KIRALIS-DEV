import {buildMonthGrid,type MonthCoordinates} from '@/lib/calendar';
import {object,safe,uuid} from './history';
import {isValidIsoCalendarDate} from '@/lib/vehicles/compliance';
export type CalendarMode='month'|'week'|'list';
export function calendarMode(v:unknown):CalendarMode{return v==='week'||v==='list'?v:'month';}
export function selectedCalendarDate(raw:unknown,coords:MonthCoordinates,today:string){const month=String(coords.year).padStart(4,'0')+'-'+String(coords.month+1).padStart(2,'0');return typeof raw==='string'&&isValidIsoCalendarDate(raw)&&raw.startsWith(month)?raw:today.startsWith(month)?today:month+'-01';}
export function shiftCalendarDay(date:string,delta:number){return new Date(Date.parse(date+'T00:00:00Z')+delta*86400000).toISOString().slice(0,10);}
export function calendarWeek(date:string){const monday=shiftCalendarDay(date,-((new Date(date+'T00:00:00Z').getUTCDay()+6)%7));return Array.from({length:7},(_,i)=>shiftCalendarDay(monday,i));}
export function calendarMonth(raw:unknown,today:string):MonthCoordinates{const month=typeof raw==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(raw)?raw:today.slice(0,7);const [y,m]=month.split('-').map(Number);const [ty,tm]=today.split('-').map(Number);return y>=1901&&y<=2198?{year:y,month:m-1}:{year:ty,month:tm-1};}
export function calendarBounds(coords:MonthCoordinates,today:string){const cells=buildMonthGrid(coords,today);return {start:cells[0].isoDate,end:new Date(Date.parse(cells[41].isoDate+'T00:00:00Z')+86400000).toISOString().slice(0,10)};}
export function calendarHref(coords:MonthCoordinates,vehicle:string,mode:CalendarMode='month',date?:string){const q=new URLSearchParams({month:String(coords.year).padStart(4,'0')+'-'+String(coords.month+1).padStart(2,'0')});if(uuid(vehicle))q.set('vehicle',vehicle);if(mode!=='month')q.set('view',mode);if(date&&isValidIsoCalendarDate(date))q.set('date',date);return '/calendar?'+q.toString();}
export function parseCalendarData(raw:unknown,agencyId:string){if(!object(raw)||raw.agencyId!==agencyId||!safe(raw.count)||raw.count<0||!Array.isArray(raw.reservations)||raw.reservations.length!==Math.min(2000,raw.count)||!Array.isArray(raw.vehicles)||!Array.isArray(raw.customers)||!raw.reservations.every(r=>object(r)&&r.agency_id===agencyId&&uuid(r.id)&&uuid(r.vehicle_id)&&uuid(r.customer_id)))return null;return raw;}
