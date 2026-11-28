import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {KIRALIS_OFFER,annualSavings,annualDiscount,annualMonthlyEquivalent,trialLabel} from './subscription';
import {evaluateAuthRouteGuard} from './auth/route-guard';
test('Owner-approved pricing and free month use a single source of truth',()=>{
 assert.deepEqual(KIRALIS_OFFER,{currency:'TND',monthly:49,annual:490,trialMonths:1});
 assert.equal(annualSavings,98);assert.equal(annualDiscount,17);assert.equal(annualMonthlyEquivalent,'40.83');assert.equal(trialLabel,'First month free');
 for(const path of ['app/signup/page.tsx','app/settings/page.tsx','components/commercial/subscription-offer.tsx'])assert.match(fs.readFileSync(path,'utf8'),/KIRALIS_OFFER/);
});
test('Public pricing does not make subscription settings or private operations public',()=>{
 for(const configured of [true,false]){
  const guard=(pathname:string)=>evaluateAuthRouteGuard({pathname,isAuthenticated:false,isSupabaseConfigured:configured});
  assert.equal(guard('/pricing').action,'allow');
  for(const path of ['/settings/subscription','/api/settings','/vehicles','/pricing/private'])assert.equal(guard(path).action,'redirect',path);
 }
 assert.match(fs.readFileSync('app/settings/subscription/page.tsx','utf8'),/activeMembership\.role!=='owner'/);
});
