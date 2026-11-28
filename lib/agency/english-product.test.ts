import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { validateAgencyProfile } from './settings';
import { NAV_ITEMS } from '@/lib/navigation';
import { SUPPORTED_LOCALES, getDictionary } from '@/lib/i18n/dictionaries';
import { getVehiclesCopy } from '@/lib/vehicles/i18n';
import { getReservationCopy } from '@/lib/reservations/copy';

const valid={
  name:'Ocean Drive Rentals',
  legalName:'Ocean Drive Rentals Ltd',
  email:'office@example.com',
  phone:'+216 70000000',
  city:'Tunis',
  address:'Avenue 1',
};
test('Owner-editable profile validates the business name and contact fields',()=>{
  const good=validateAgencyProfile(valid);
  assert.equal(good.ok,true);
  assert.equal(validateAgencyProfile({...valid,name:'A'}).ok,false);
  assert.equal(validateAgencyProfile({...valid,email:'not-email'}).ok,false);
  assert.equal(validateAgencyProfile({...valid,address:'x'.repeat(261)}).ok,false);
  assert.equal(validateAgencyProfile({...valid,name:' Atlas  '}).ok,true);
  assert.equal(validateAgencyProfile({...valid,email:''}).ok,true);
});
test('Settings cannot change agency IDs, roles, legal financial/tax defaults, or RLS',()=>{
  for(const field of [
    'agencyId','id','role','currency_code','timezone','vat_rate_bps',
    'default_locale','created_by','plan',
  ])assert.equal(validateAgencyProfile({...valid,[field]:'spoof'}).ok,false,field);
  assert.equal(validateAgencyProfile({...valid,city:null}).ok,false);
});
test('Runtime displays English-only copy with no language switching',()=>{
  assert.deepEqual(SUPPORTED_LOCALES,['en']);
  assert.equal(getDictionary('fr').dir,'ltr');
  assert.equal(getDictionary('ar').modules.dashboard.title,'Dashboard');
  assert.equal(getDictionary('en').modules.reservations.navLabel,'Reservations');
  assert.equal(getReservationCopy('fr').newBooking,getReservationCopy('en').newBooking);
  assert.equal(getVehiclesCopy('ar').toolbar.reset,getVehiclesCopy('en').toolbar.reset);
});
test('Mobile staff navigation exposes bookings, not unfinished dummy modules',()=>{
  const visible=new Set(NAV_ITEMS.map(x=>x.key));
  for(const moduleKey of ['dashboard','reservations','vehicles','customers','contracts','calendar','reports','settings','maintenance','team','payments'])
    assert.ok(visible.has(moduleKey as typeof NAV_ITEMS[number]['key']),moduleKey);
  for(const moduleKey of ['assistant'])
    assert.equal(visible.has(moduleKey as typeof NAV_ITEMS[number]['key']),false);
});
test('Profile API authenticates, authorizes, validates and scopes updates',()=>{
  const file=fs.readFileSync(path.join(process.cwd(),'app/api/settings/route.ts'),'utf8');
  assert.match(file,/isTrustedOriginRequest/);
  assert.match(file,/resolveAuthenticatedAgencyForApi/);
  assert.match(file,/role!=='owner'/);
  assert.match(file,/validateAgencyProfile/);
  assert.match(file,/\.eq\('id',ctx\.activeAgency\.id\)/);
  assert.doesNotMatch(file,/service_role|currency_code:|vat_rate_bps:|default_locale:/);
});
test('Layout is English-only with no untranslated switcher or fake phase labels',()=>{
  const read=(p:string)=>fs.readFileSync(path.join(process.cwd(),p),'utf8');
  assert.match(read('app/layout.tsx'),/<html lang="en" dir="ltr"/);
  assert.doesNotMatch(read('components/layout/topbar.tsx'),/SUPPORTED_LOCALES|setLocale/);
  assert.doesNotMatch(read('components/layout/sidebar.tsx'),/SUPPORTED_LOCALES|setLocale/);
  assert.doesNotMatch(read('components/ui/page-header.tsx'),/noDatabaseConnected|phase1Label/);
});

test('Finance route exposes a real role-gated workflow, not a placeholder',()=>{
 const page=fs.readFileSync(path.join(process.cwd(),'app/payments/page.tsx'),'utf8');
 const api=fs.readFileSync(path.join(process.cwd(),'app/api/payments/route.ts'),'utf8');
 assert.match(page,/canManageFinance\(activeMembership.role\)/);
 assert.match(page,/loadFinance\(activeAgency.id\)/);
 assert.match(api,/canManageFinance\(ctx.activeMembership.role\)/);
 assert.match(api,/validateFinanceDraft/);
});
