
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {amountFromInput,validateFinanceDraft,summarizeFinance,canManageFinance,sameEntry,type FinanceEntry,type FinanceBooking} from './domain';
const booking='11111111-1111-4111-8111-111111111111',key='22222222-2222-4222-8222-222222222222';
const raw={requestId:key,reservationId:booking,kind:'rental_payment',amountMinor:25000,method:'cash',memo:''};
test('finance amounts are exact millimes and positive validated entries',()=>{assert.equal(amountFromInput('12.345'),12345);assert.equal(amountFromInput('1.2345'),null);assert.ok(validateFinanceDraft(raw));assert.equal(validateFinanceDraft({...raw,amountMinor:0}),null);assert.equal(validateFinanceDraft({...raw,agency_id:'spoof'}),null);assert.equal(validateFinanceDraft({...raw,kind:'expense',reservationId:null}),null);});
test('balances distinguish refundable security deposits, expenses and rental payments',()=>{
 const row=(kind:FinanceEntry['kind'],amount_minor:number)=>({kind,amount_minor,currency_code:'TND',reservation_id:kind==='expense'?null:booking} as FinanceEntry);
 const b={id:booking,status:'confirmed',total_minor:100000,deposit_minor:50000,currency_code:'TND'} as FinanceBooking;
 const s=summarizeFinance([row('rental_payment',50000),row('rental_refund',10000),row('deposit_received',50000),row('deposit_refunded',20000),row('expense',5000)],[b]);
 assert.equal(s.rental,40000);assert.equal(s.deposit,30000);assert.equal(s.outstanding,60000);assert.equal(s.netCash,65000);assert.equal(s.expenses,5000);
 assert.equal(summarizeFinance([], [{...b,status:'cancelled'}]).outstanding,0);
});
test('finance permissions and retry identity are strict',()=>{assert.equal(canManageFinance('agent'),false);assert.equal(canManageFinance('owner'),true);const d=validateFinanceDraft(raw)!;const e={request_id:key,reservation_id:booking,kind:'rental_payment',amount_minor:25000,method:'cash',memo:''} as FinanceEntry;assert.equal(sameEntry(e,d),true);assert.equal(sameEntry({...e,amount_minor:1},d),false);});
test('draft migration has forced RLS, tenant FK, serialized booking checks and no client updates',()=>{const sql=fs.readFileSync('supabase/migrations/202611280004_finance_ledger.sql','utf8');assert.match(sql,/FORCE ROW LEVEL SECURITY/);assert.match(sql,/FOREIGN KEY \(agency_id,reservation_id\)/);assert.match(sql,/FOR UPDATE/);assert.match(sql,/UNIQUE \(agency_id,request_id\)/);assert.match(sql,/auth.uid\(\) IS NULL/);assert.doesNotMatch(sql,/GRANT (?:UPDATE|DELETE)/i);});
