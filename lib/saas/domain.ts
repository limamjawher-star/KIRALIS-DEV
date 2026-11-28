export type ApprovalStatus='pending'|'approved'|'suspended';
export type CommercialAccess={status:'pending'|'suspended'|'trial'|'active'|'expired'|'unavailable';enforcement:boolean;read_only:boolean;reminder?:RenewalReminder|null};
export type CommercialMetrics={pending:number;suspended:number;renewal_due:number;monthly_active:number;annual_active:number;mrr_minor:number;arr_minor:number;confirmed_this_month_minor:number;confirmed_all_time_minor:number;enforcement:boolean;months:{month:string;amount_minor:number}[]};
export type PaidPlan='monthly'|'annual';
export type SubscriptionRow={agency_id:string;trial_started_at:string;trial_ends_at:string;paid_plan:PaidPlan|null;paid_started_at:string|null;paid_ends_at:string|null;version:number;updated_at:string;approval_status?:ApprovalStatus};
export type SubscriptionDirectory={commercial:CommercialMetrics;total:number;trial:number;active:number;expired:number;rows:(SubscriptionRow&{agency_name:string})[];recent:{id:string;agency_id:string;agency_name:string;plan:PaidPlan;amount_minor:number;term_starts_at:string;term_ends_at:string;recorded_at:string}[]};
export function subscriptionStatus(s:SubscriptionRow,now=Date.now()):'trial'|'active'|'expired'|'unknown'{
 const trial=Date.parse(s.trial_ends_at),paid=s.paid_ends_at?Date.parse(s.paid_ends_at):null,start=s.paid_started_at?Date.parse(s.paid_started_at):null;
 if(!Number.isFinite(trial)||!Number.isFinite(now))return 'unknown';
 if(trial>now)return 'trial';
 if(s.paid_plan&&paid!==null&&start!==null){if(!Number.isFinite(paid)||!Number.isFinite(start))return 'unknown';if(start<=now&&paid>now)return 'active';}
 return 'expired';
}
export function dateLabel(value:string|null){if(!value)return '—';const date=new Date(value);return Number.isFinite(date.getTime())?new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'}).format(date)+' UTC':'—';}
export function validateTermInput(raw:unknown){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const r=raw as Record<string,unknown>;
 if(Object.keys(r).some(k=>!['agencyId','version','plan','reference','confirmed'].includes(k)))return null;
 if(typeof r.agencyId!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(r.agencyId)||typeof r.version!=='number'||!Number.isSafeInteger(r.version)||r.version<1||r.version>2147483647||(r.plan!=='monthly'&&r.plan!=='annual')||typeof r.reference!=='string'||! /^[A-Za-z0-9][A-Za-z0-9 ._/-]{2,79}$/.test(r.reference.trim())||r.confirmed!==true)return null;
 return {agencyId:r.agencyId,version:r.version,plan:r.plan,reference:r.reference.trim()};
}

export function commercialMoney(minor:number){return new Intl.NumberFormat('en-GB',{minimumFractionDigits:2,maximumFractionDigits:3}).format(minor/1000)+' TND';}
export function validateAgencyStatusInput(raw:unknown){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;const r=raw as Record<string,unknown>;
 if(Object.keys(r).some(k=>!['agencyId','version','status','confirmed'].includes(k))||typeof r.agencyId!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(r.agencyId)||typeof r.version!=='number'||!Number.isSafeInteger(r.version)||r.version<1||r.version>2147483647||(r.status!=='approved'&&r.status!=='suspended')||r.confirmed!==true)return null;
 return {agencyId:r.agencyId,version:r.version,status:r.status};
}

export type RenewalReminder={due_at:string;kind:'overdue'|'upcoming';term:'trial'|'paid'};
export type RenewalQueue={total:number;overdue:number;rows:(RenewalReminder&{agency_id:string;agency_name:string})[]};
export type SubscriptionReceipt={id:string;agency_id:string;plan:PaidPlan;amount_minor:number;term_starts_at:string;term_ends_at:string;recorded_at:string};
export const receiptColumns='id,agency_id,plan,amount_minor,term_starts_at,term_ends_at,recorded_at';
export function isReceiptId(id:string){return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);}
export function renewalMessage(r:RenewalReminder){const subject=r.term==='trial'?'Free trial':'Paid subscription';return subject+(r.kind==='overdue'?' ended on ':' ends on ')+dateLabel(r.due_at)+'. Contact KIRALIS support to arrange your next term.';}
