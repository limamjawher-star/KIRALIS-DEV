import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {evaluateAuthRouteGuard} from './auth/route-guard';
const read=(p:string)=>fs.readFileSync(p,'utf8');
test('Public landing is exact-route only; dashboard and records remain authenticated',()=>{
 for(const configured of [true,false]){
  const guard=(pathname:string)=>evaluateAuthRouteGuard({pathname,isAuthenticated:false,isSupabaseConfigured:configured});
  assert.equal(guard('/welcome').action,'allow');
  for(const p of ['/','/welcome/private','/customers','/contracts/preview/example','/settings/subscription','/api/payments'])assert.equal(guard(p).action,'redirect',p);
 }
 const page=read('app/welcome/page.tsx');assert.match(page,/KIRALIS_OFFER/);assert.match(page,/SubscriptionOffer publicPage/);assert.match(page,/Illustrative preview/);assert.doesNotMatch(page,/getServerAgencyContext|createSupabaseServerClient|requireActiveAgencyContext/);
});
test('Record dialogs retain semantic labels and independently scrolling form bodies',()=>{
 for(const p of ['components/vehicles/vehicle-form-modal.tsx','components/customers/add-customer-modal.tsx','components/reservations/reservations-workspace.tsx','components/vehicles/vehicle-detail-drawer.tsx','components/customers/customer-detail-drawer.tsx']){
  const src=read(p);assert.match(src,/role="dialog"/);assert.match(src,/aria-modal="true"/);assert.match(src,/aria-labelledby=/);assert.match(src,/kiralis-record-body/);assert.match(src,/kiralis-record-footer/);
 }
});
test('Rental summary keeps the non-binding disclaimer and print-only layout',()=>{
 const src=read('components/contracts/rental-agreement-preview.tsx');assert.match(src,/Non-binding preview/);assert.match(src,/Not signed/);assert.match(src,/window\.print\(\)/);assert.match(src,/@page \{size:A4/);assert.match(src,/kiralis-document-grid/);
});
