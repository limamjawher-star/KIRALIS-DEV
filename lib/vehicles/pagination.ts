import {object,safe,uuid} from '@/lib/operations/history';
import {VEHICLE_STATUS_VALUES,VEHICLE_TRANSMISSION_VALUES,VEHICLE_FUEL_VALUES,VEHICLE_SORT_OPTIONS,type VehicleRecord,type VehicleFilterState,type VehicleFleetSummary} from './types';
import type {FleetComplianceSummary} from './compliance';
export type FleetQuery=VehicleFilterState&{page:number};
export type FleetPageData={agencyId:string;page:number;count:number;vehicles:VehicleRecord[];summary:VehicleFleetSummary;compliance:FleetComplianceSummary;incompleteCompliance:boolean;categories:string[]};
export function parseFleetQuery(raw:Record<string,unknown>):FleetQuery{const p=typeof raw.page==='string'?Number(raw.page):1;const read=(k:string,n=120)=>typeof raw[k]==='string'?(raw[k] as string).trim().slice(0,n):'';const compliance=['expired','expiring_soon','valid','not_provided'] as const;return {page:safe(p)&&p>=1&&p<=1000000?p:1,search:read('q'),status:VEHICLE_STATUS_VALUES.find(x=>x===raw.status)??'all',compliance:compliance.find(x=>x===raw.compliance)??'all',category:read('category',100)||'all',transmission:VEHICLE_TRANSMISSION_VALUES.find(x=>x===raw.transmission)??'all',fuelType:VEHICLE_FUEL_VALUES.find(x=>x===raw.fuel)??'all',sortBy:VEHICLE_SORT_OPTIONS.find(x=>x.value===raw.sort)?.value??'newest'};}
export function fleetHref(q:FleetQuery){return '/vehicles?'+new URLSearchParams({page:String(q.page),q:q.search,status:q.status,compliance:q.compliance,category:q.category,transmission:q.transmission,fuel:q.fuelType,sort:q.sortBy}).toString();}
export function parseFleetPage(raw:unknown,agencyId:string):FleetPageData|null{
 if(!object(raw)||raw.agencyId!==agencyId||!safe(raw.page)||!safe(raw.count)||raw.count<0||raw.page<1||raw.page>Math.max(1,Math.ceil(raw.count/25))||!object(raw.summary)||!object(raw.compliance)||typeof raw.incompleteCompliance!=='boolean')return null;
 const s=raw.summary,c=raw.compliance;
 if(!['totalCount','availableCount','rentedCount','maintenanceCount','retiredCount'].every(k=>safe(s[k])&&Number(s[k])>=0)||Number(s.totalCount)<raw.count||Number(s.totalCount)!==Number(s.availableCount)+Number(s.rentedCount)+Number(s.maintenanceCount)+Number(s.retiredCount))return null;
 if(!['warningThresholdDays','vehiclesWithExpiredCount','vehiclesWithExpiringSoonCount','vehiclesValidCount','vehiclesNotProvidedCount','expiredDocumentsCount','expiringSoonDocumentsCount'].every(k=>safe(c[k])&&Number(c[k])>=0)||typeof c.referenceDate!=='string'||typeof c.timeZone!=='string')return null;
 if(!Array.isArray(raw.vehicles)||raw.vehicles.length!==Math.min(25,Math.max(0,raw.count-(raw.page-1)*25))||!raw.vehicles.every(v=>object(v)&&v.agency_id===agencyId&&uuid(v.id)&&typeof v.plate_number==='string'&&typeof v.brand==='string'&&typeof v.model==='string'&&safe(v.daily_rate_minor)&&safe(v.deposit_minor)&&safe(v.odometer_km)&&VEHICLE_STATUS_VALUES.includes(v.status as VehicleRecord['status'])))return null;
 if(!Array.isArray(raw.categories)||raw.categories.length>200||!raw.categories.every(x=>typeof x==='string'))return null;
 return raw as unknown as FleetPageData;
}
