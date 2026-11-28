
import { isValidUuid } from '@/lib/agency/types';
import { parseTndToMillimes } from '@/lib/currency';
export const KINDS=['rental_payment','rental_refund','deposit_received','deposit_refunded','expense'] as const;
export const METHODS=['cash','bank_transfer','card_external','other'] as const;
export type Kind=typeof KINDS[number];
export type Method=typeof METHODS[number];
export const KIND_LABEL:Record<Kind,string>={rental_payment:'Rental payment',rental_refund:'Rental refund',deposit_received:'Deposit received',deposit_refunded:'Deposit refunded',expense:'Expense'};
export const METHOD_LABEL:Record<Method,string>={cash:'Cash',bank_transfer:'Bank transfer',card_external:'Card (external)',other:'Other'};
export type FinanceEntry={id:string;agency_id:string;reservation_id:string|null;request_id:string;kind:Kind;amount_minor:number;currency_code:'TND';method:Method;memo:string;created_at:string};
export type FinanceBooking={id:string;reference_code:string;status:string;total_minor:number;deposit_minor:number;currency_code:string};
export type FinanceDraft={requestId:string;reservationId:string|null;kind:Kind;amountMinor:number;method:Method;memo:string};
export const ENTRY_COLUMNS='id,agency_id,reservation_id,request_id,kind,amount_minor,currency_code,method,memo,created_at';
export function canManageFinance(role:string){return role==='owner'||role==='manager';}
export function validateFinanceDraft(raw:unknown): FinanceDraft|null {
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const x=raw as Record<string,unknown>;
 if(Object.keys(x).length!==6||Object.keys(x).some(k=>!['requestId','reservationId','kind','amountMinor','method','memo'].includes(k)))return null;
 if(typeof x.requestId!=='string'||!isValidUuid(x.requestId)||!KINDS.includes(x.kind as Kind)||!METHODS.includes(x.method as Method))return null;
 if(typeof x.amountMinor!=='number'||!Number.isSafeInteger(x.amountMinor)||x.amountMinor<1||x.amountMinor>1000000000||typeof x.memo!=='string'||x.memo.length>240)return null;
 if(x.kind==='expense' ? x.reservationId!==null||!x.memo.trim() : typeof x.reservationId!=='string'||!isValidUuid(x.reservationId))return null;
 return {requestId:x.requestId.trim(),reservationId:typeof x.reservationId==='string'?x.reservationId.trim():null,kind:x.kind as Kind,amountMinor:x.amountMinor,method:x.method as Method,memo:x.memo.trim()};
}
export function amountFromInput(raw:string){return /^\d+(?:[.,]\d{1,3})?$/.test(raw.trim())?parseTndToMillimes(raw):null;}
export function sameEntry(e:FinanceEntry,d:FinanceDraft){return e.request_id===d.requestId&&e.reservation_id===d.reservationId&&e.kind===d.kind&&e.amount_minor===d.amountMinor&&e.method===d.method&&e.memo===d.memo;}
export function summarizeFinance(entries:readonly FinanceEntry[],bookings:readonly FinanceBooking[]){
 const balances=new Map<string,{rental:number;deposit:number}>();
 let rental=0,deposit=0,expenses=0;
 for(const e of entries){
  const n=e.amount_minor;
  if(!Number.isSafeInteger(n)||n<1||e.currency_code!=='TND')throw Error('Invalid ledger amount');
  if(e.kind==='expense'){expenses+=n;continue;}
  if(!e.reservation_id)throw Error('Missing booking');
  const b=balances.get(e.reservation_id)??{rental:0,deposit:0};
  if(e.kind==='rental_payment'){b.rental+=n;rental+=n;}
  if(e.kind==='rental_refund'){b.rental-=n;rental-=n;}
  if(e.kind==='deposit_received'){b.deposit+=n;deposit+=n;}
  if(e.kind==='deposit_refunded'){b.deposit-=n;deposit-=n;}
  balances.set(e.reservation_id,b);
 }
 const outstanding=bookings.filter(b=>['confirmed','active','completed'].includes(b.status)&&b.currency_code==='TND').reduce((sum,b)=>sum+Math.max(0,b.total_minor-(balances.get(b.id)?.rental??0)),0);
 return {rental,deposit,expenses,netCash:rental+deposit-expenses,outstanding,balances};
}
