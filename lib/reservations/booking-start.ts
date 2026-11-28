import {isValidIsoCalendarDate} from '@/lib/vehicles/compliance';
import {uuid} from '@/lib/operations/history';
export type BookingStart={date?:string;vehicleId?:string;customerId?:string};
export function readBookingStart(raw:Record<string,unknown>):BookingStart{
 if(raw.new!=='1')return {};
 return {date:typeof raw.date==='string'&&isValidIsoCalendarDate(raw.date)?raw.date:undefined,vehicleId:uuid(raw.vehicleId)?raw.vehicleId:undefined,customerId:uuid(raw.customerId)?raw.customerId:undefined};
}
export function bookingStartHref(start:BookingStart){const q=new URLSearchParams({new:'1'});if(start.date&&isValidIsoCalendarDate(start.date))q.set('date',start.date);if(uuid(start.vehicleId))q.set('vehicleId',start.vehicleId);if(uuid(start.customerId))q.set('customerId',start.customerId);return '/reservations?'+q.toString();}
export function addBookingDays(date:string,days:number){if(!isValidIsoCalendarDate(date)||!Number.isInteger(days)||days<1||days>30)return '';const result=new Date(Date.parse(date+'T00:00:00Z')+days*86400000).toISOString().slice(0,10);return isValidIsoCalendarDate(result)?result:'';}
export function suggestedBookingDates(date?:string){const end=date?addBookingDays(date,1):'';return date&&end?{pickupAt:date+'T09:00',returnAt:end+'T09:00'}:{pickupAt:'',returnAt:''};}
