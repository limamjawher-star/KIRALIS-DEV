import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=(p:string)=>fs.readFileSync(p,'utf8');
test('Operational KPI cards share the dashboard visual hierarchy',()=>{
 const strip=read('components/ui/stat-strip.tsx');assert.match(strip,/rounded-xl border/);assert.match(strip,/break-words font-display text-2xl font-bold/);
 for(const p of ['components/vehicles/vehicles-workspace.tsx','components/customers/customers-directory.tsx','components/finance/finance-workspace.tsx','components/maintenance/maintenance-workspace.tsx','components/reports/business-intelligence.tsx'])assert.match(read(p),/<StatStrip/);
});
test('Finance keeps desktop history and mobile transaction cards over the same paginated rows',()=>{
 const src=read('components/finance/finance-workspace.tsx');
 assert.match(src,/aria-label="Transaction history"/);assert.match(src,/aria-label="Transaction history mobile"/);assert.equal((src.match(/rows\.map\(e=>/g)||[]).length,2);
 assert.match(src,/x-expected-agency-id/);assert.match(src,/pending\.current/);
});
test('Calendar preserves date selection and indicates the current date',()=>{
 const src=read('components/modules/calendar-view.tsx');
 assert.match(src,/aria-current=\{cell\.isToday/);assert.match(src,/setSelectedDate\(cell\.isoDate\)/);
});
