import test from 'node:test';import assert from 'node:assert/strict';
import {parseHistoryQuery,parseHistoryData,historyHref} from './history';
import {calendarMonth,calendarBounds} from './calendar';
import {financialWindow,parseFinanceSummary} from './finance-summary';
test('history filters and rejects truncated or cross-tenant response',()=>{const q=parseHistoryQuery({page:'1000001',status:'wrong',q:'A&B'},'fleet');assert.deepEqual(q,{page:1,status:'all',search:'A&B'});assert.match(historyHref('/vehicles',q),/q=A%26B/);const raw={agencyId:'a',module:'fleet',page:1,count:0,rows:[]};assert.ok(parseHistoryData(raw,'a','fleet'));assert.equal(parseHistoryData({...raw,count:2},'a','fleet'),null);assert.equal(parseHistoryData(raw,'b','fleet'),null);});
test('calendar window exactly six weeks across year boundaries',()=>{const c=calendarMonth('2026-12','2026-11-28');const b=calendarBounds(c,'2026-11-28');assert.equal((Date.parse(b.end)-Date.parse(b.start))/86400000,42);assert.equal(calendarMonth('2026-99','2026-11-28').month,10);});
test('financial report window and tenant validation',()=>{const w=financialWindow({fp:'year',fd:'2026-11-28'},'2026-11-28');assert.equal(w.startDate,'2026-01-01');assert.equal(w.endDateExclusive,'2027-01-01');assert.equal(parseFinanceSummary({agencyId:'b'},'a',w.startDate,w.endDateExclusive),null);});
