import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const cases=[
 ['app/api/payments/route.ts','components/finance/finance-workspace.tsx','agencyId'],
 ['app/api/maintenance/route.ts','components/maintenance/maintenance-workspace.tsx','agencyId'],
 ['app/api/settings/route.ts','components/modules/settings-view.tsx','agency.id'],
 ['app/api/team/invitations/route.ts','components/modules/team-workspace.tsx','agency.id'],
 ['app/api/team/invitations/[id]/route.ts','components/modules/team-workspace.tsx','agency.id'],
 ['app/api/team/members/[id]/route.ts','components/modules/team-workspace.tsx','agency.id'],
];
test('Sensitive workspace mutations reject missing or mismatched expected agency before any write',()=>{
 for(const [api,ui,agency] of cases){
 const route=fs.readFileSync(api,'utf8');const client=fs.readFileSync(ui,'utf8');
 const mutation=route.slice(route.search(/export async function (POST|PATCH|DELETE)/));
 const guard=mutation.indexOf("request.headers.get('x-expected-agency-id')!==ctx.activeAgency.id");
 const firstWrite=mutation.search(/ctx\.supabase\.(rpc\(|from\()/);
 assert.ok(guard>0&&firstWrite>guard,api);assert.ok(mutation.includes("request.headers.get('origin')"),api);assert.ok(client.includes("'x-expected-agency-id':"+agency),ui);
 }
});
