import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('Create routes reject a stale or missing workspace before validation and writes',()=>{
 for(const path of ['app/api/customers/route.ts','app/api/vehicles/route.ts']){
  const src=fs.readFileSync(path,'utf8').split('export async function POST(')[1];
  assert.ok(src);
  const guard=src.indexOf("request.headers.get('x-expected-agency-id') !== ctx.activeAgency.id");
  assert.ok(guard>src.indexOf('resolveAuthenticatedAgencyForApi()'),path);
  assert.ok(guard<src.indexOf('readBoundedJson(request'),path);
  assert.match(src,/code: 'agency_changed'/);
  assert.match(src,/status: 409/);
 }
 assert.match(fs.readFileSync('components/customers/add-customer-modal.tsx','utf8'),/submitCreateCustomer\(values, fetch, agencyId\)/);
 assert.match(fs.readFileSync('components/vehicles/vehicle-form-modal.tsx','utf8'),/'x-expected-agency-id': agencyId/);
});
test('Vercel uses the committed Bun lockfile without regenerating dependencies',()=>{
 const config=JSON.parse(fs.readFileSync('vercel.json','utf8'));
 assert.equal(config.installCommand,'bun install --frozen-lockfile');
 assert.equal(config.buildCommand,'bun run build');
 assert.ok(fs.existsSync('bun.lock'));
});
