export const supportCategories=['onboarding','billing','technical','data','other'] as const;
export type SupportCategory=typeof supportCategories[number];
export type SupportTicket={id:string;agency_id:string;agency_name:string;category:SupportCategory;subject:string;description:string;status:'open'|'resolved';resolution:string|null;resolved_at:string|null;created_at:string};
export type SupportPage={total:number;rows:SupportTicket[]};
export function isUuid(v:unknown):v is string{return typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);}
export function supportInput(raw:unknown){if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;const r=raw as Record<string,unknown>;if(Object.keys(r).some(k=>!['key','category','subject','description'].includes(k))||!isUuid(r.key)||!supportCategories.includes(r.category as SupportCategory)||typeof r.subject!=='string'||typeof r.description!=='string')return null;const subject=r.subject.trim(),description=r.description.trim();if(subject.length<3||subject.length>100||description.length<10||description.length>1500)return null;return {key:r.key,category:r.category as SupportCategory,subject,description};}
export const datasets={
 vehicles:{label:'Fleet',columns:'id,plate_number,vin,brand,model,model_year,category,transmission,fuel_type,seats,odometer_km,daily_rate_minor,deposit_minor,currency_code,status,insurance_expires_on,technical_inspection_expires_on,vignette_expires_on,weekly_rate_minor,monthly_rate_minor,created_at,updated_at'},
 customers:{label:'Customers',columns:'id,customer_type,full_name,company_name,email,phone,driver_license_expiry,city,country_code,created_at,updated_at'},
 customer_drivers:{label:'Authorized drivers',columns:'id,customer_id,full_name,licence_issuing_country,licence_category,licence_expires_on,verification_status,is_active,created_at,updated_at'},
 vehicle_seasonal_rates:{label:'Seasonal rates',columns:'id,vehicle_id,label,start_date,end_date,daily_rate_minor,is_active,created_at,updated_at'},
 reservations:{label:'Reservations',columns:'id,reference_code,vehicle_id,customer_id,status,pickup_at,return_at,currency_code,daily_rate_minor,subtotal_minor,tax_minor,discount_minor,total_minor,deposit_minor,created_at,updated_at'},
 rental_contracts:{label:'Contract registry',columns:'id,reservation_id,contract_number,status,template_version,created_at,updated_at'},
 vehicle_handover_inspections:{label:'Handover records',columns:'id,reservation_id,inspection_kind,odometer_km,fuel_percent,exterior_condition,interior_condition,keys_count,documents_present,staff_attested,created_at'},
 finance_entries:{label:'Financial ledger',columns:'id,reservation_id,kind,amount_minor,currency_code,method,created_at'},
 maintenance_events:{label:'Maintenance',columns:'id,vehicle_id,kind,schedule_id,title,due_date,due_odometer_km,observed_odometer_km,expense_id,created_at'}
} as const;
export type Dataset=keyof typeof datasets;
export function isDataset(v:unknown):v is Dataset{return typeof v==='string'&&Object.prototype.hasOwnProperty.call(datasets,v);}
export const EXPORT_LIMIT=1000;
export const SNAPSHOT_LIMIT=5000;
export const EXPORT_MAX_BYTES=2_000_000;
export function exportComplete(count:number|null,rows:number){return count!==null&&count>=0&&count<=EXPORT_LIMIT&&count===rows;}

export function validateSnapshot(raw:unknown,agencyId:string,dataset:Dataset){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const x=raw as Record<string,unknown>;
 if(x.agencyId!==agencyId||x.dataset!==dataset||typeof x.tooLarge!=='boolean')return null;
 if(x.tooLarge)return {tooLarge:true as const};
 if(typeof x.count!=='number'||!Number.isSafeInteger(x.count)||x.count<0||x.count>SNAPSHOT_LIMIT||typeof x.exportedAt!=='string'||!Number.isFinite(Date.parse(x.exportedAt))||!Array.isArray(x.records)||x.records.length!==x.count)return null;
 const fields=new Set(datasets[dataset].columns.split(','));
 if(!x.records.every(row=>row&&typeof row==='object'&&!Array.isArray(row)&&isUuid(row.id)&&Object.keys(row).every(k=>fields.has(k))&&Object.keys(row).length===fields.size))return null;
 if(new Set(x.records.map(row=>row.id)).size!==x.count)return null;
 return {tooLarge:false as const,count:x.count,records:x.records as Record<string,unknown>[],exportedAt:x.exportedAt};
}
