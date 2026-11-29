import test from 'node:test';
import assert from 'node:assert/strict';
import {parseFinanceQuery,parseFinancePage,financePageHref} from './pagination';
test('Finance query bounds page, kind and search; URL encodes literal input',()=>{
 assert.deepEqual(parseFinanceQuery({page:['1','2'],kind:'invalid',q:'x'.repeat(200)}),{page:1,kind:'all',search:'x'.repeat(100),bookingSearch:''});
 assert.equal(parseFinanceQuery({page:'1000001'}).page,1);
 assert.match(financePageHref(parseFinanceQuery({page:'33',q:'x&y',kind:'expense'})),/page=33.*q=x%26y/);
});
test('Finance response accepts a valid empty ledger and rejects incomplete or unsafe data',()=>{
 const row={agencyId:'a',page:1,count:0,entries:[],bookings:[],totals:{rental:0,deposit:0,expenses:0,outstanding:0,netCash:0}};
 assert.equal(parseFinancePage(row,'a')?.count,0);
 assert.equal(parseFinancePage({...row,count:820},'a'),null);
 assert.equal(parseFinancePage(row,'b'),null);
 assert.equal(parseFinancePage({...row,totals:{...row.totals,rental:Number.MAX_SAFE_INTEGER+1}},'a'),null);
});
