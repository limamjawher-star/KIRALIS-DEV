import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
 validateInvitationInput,isTeamSchemaMissing,validateStaffChange,effectiveInvitationStatus,type TeamInvitation,
} from './domain';
import { createInvitationToken,hashInvitationToken } from './tokens';

const read=(p:string)=>fs.readFileSync(path.join(process.cwd(),p),'utf8');

test('Secure team tokens are fresh, high entropy and SHA-256 hashed',()=>{
  const a=createInvitationToken(),b=createInvitationToken();
  assert.equal(a.length,43);
  assert.match(a,/^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(a,b);
  assert.equal(hashInvitationToken(a)?.length,64);
  assert.notEqual(hashInvitationToken(a),hashInvitationToken(b));
  assert.equal(hashInvitationToken('abc'),null);
  assert.equal(hashInvitationToken(a+'!'),null);
});
test('Invitations allow verified email and manager/agent only; owner spoofing rejected',()=>{
  const good=validateInvitationInput({email:' Staff@Agency.com ',role:'agent'});
  assert.equal(good.ok,true);
  if(good.ok)assert.equal(good.email,'staff@agency.com');
  for(const bad of [
    {email:'bad',role:'agent'},
    {email:'test@agency.com',role:'owner'},
    {email:'test@agency.com',role:'manager',agency_id:'forged'},
    {email:'test@agency.com',role:'manager',token_hash:'forged'},
    {email:'test@agency.com',role:'manager',invited_by:'forged'},
    {email:'test@agency.com',role:'agent',expiresInHours:999999},
  ])assert.equal(validateInvitationInput(bad).ok,false);
  assert.equal(validateInvitationInput({email:'hello@agency.com',role:'manager'}).ok,true);
});
test('Missing optional team migration fails closed but does not confuse arbitrary SQL errors',()=>{
  assert.equal(isTeamSchemaMissing({code:'PGRST202'}),true);
  assert.equal(isTeamSchemaMissing({code:'42P01'}),true);
  assert.equal(isTeamSchemaMissing({code:'42501'}),false);
});
test('Team invitation API never trusts agency/user IDs or returns token hashes',()=>{
  const route=read('app/api/team/invitations/route.ts');
  const revoke=read('app/api/team/invitations/[id]/route.ts');
  const acceptance=read('app/api/team/accept/route.ts');
  const reader=read('lib/team/server.ts');
  assert.match(route,/resolveAuthenticatedAgencyForApi/);
  assert.match(route,/role!=='owner'/);
  assert.match(route,/p_agency_id:ctx\.activeAgency\.id/);
  assert.match(route,/createInvitationToken\(\)/);
  assert.match(route,/p_token_hash:hash/);
  assert.match(revoke,/isValidUuid/);
  assert.match(revoke,/p_agency_id:ctx\.activeAgency\.id/);
  assert.match(acceptance,/getAuthenticatedUser/);
  assert.match(acceptance,/hashInvitationToken/);
  assert.match(acceptance,/accept_agency_invitation/);
  assert.match(reader,/list_agency_members/);
  assert.match(reader,/TEAM_INVITATION_COLUMNS/);
  assert.doesNotMatch(reader,/token_hash/);
  for(const s of [route,revoke,acceptance])
    assert.doesNotMatch(s,/service_role|SUPABASE_SERVICE_ROLE/);
});
test('Invitation migration creates single-use verified-email agency role grants',()=>{
  const sql=read('supabase/migrations/202611210009_team_invitations.sql');
  assert.match(sql,/CREATE TABLE IF NOT EXISTS public\.agency_invitations/);
  assert.match(sql,/token_hash text NOT NULL/);
  assert.match(sql,/status = 'pending'/);
  assert.match(sql,/Only active agency owners can create invitations/);
  assert.match(sql,/auth\.users u/);
  assert.match(sql,/email_confirmed_at/);
  assert.match(sql,/FOR UPDATE/);
  assert.match(sql,/agency_invitations_one_pending_per_email/);
  assert.match(sql,/role_non_owner/);
  assert.match(sql,/audit_agency_invitation_change/);
  assert.match(sql,/FORCE ROW LEVEL SECURITY/);
});
test('Team entry uses tenant membership; invitation acceptance permits new member without old agency',()=>{
  const page=read('app/team/page.tsx');
  const accept=read('app/team/accept/page.tsx');
  const shell=read('components/layout/app-shell.tsx');
  assert.match(page,/requireActiveAgencyContext\(\)/);
  assert.match(page,/activeMembership\.role==='owner'/);
  assert.match(accept,/getAuthenticatedUser\(\)/);
  assert.doesNotMatch(accept,/requireActiveAgencyContext/);
  assert.match(shell,/pathname === '\/team\/accept'/);
});


test('Staff changes permit one action at a time and never modify owners or invited memberships',()=>{
 const valid={expectedRole:'agent',expectedStatus:'active',role:'manager',status:'active'};
 assert.ok(validateStaffChange(valid));
 for(const invalid of [{...valid,role:'owner'},{...valid,expectedRole:'owner'},{...valid,expectedStatus:'invited'},{...valid,status:'suspended'},{...valid,agency_id:'fake'},{...valid,role:'agent'}])assert.equal(validateStaffChange(invalid),null);
 assert.ok(validateStaffChange({...valid,role:'agent',status:'suspended'}));
});
test('Pending expired invitations display expired without mutating the database',()=>{
 const i={status:'pending',expires_at:'2026-11-28T00:00:00Z'} as TeamInvitation;
 assert.equal(effectiveInvitationStatus(i,'2026-11-28T00:00:00Z'),'expired');assert.equal(effectiveInvitationStatus({...i,status:'accepted'},'2026-11-29T00:00:00Z'),'accepted');
});
test('Staff writes are tenant-scoped, compare expected state and preserve owner-only policy',()=>{
 const route=read('app/api/team/members/[id]/route.ts');const sql=read('supabase/migrations/202611280006_staff_access_lockdown.sql');
 assert.match(route,/role!=='owner'/);assert.match(route,/\.eq\('agency_id',ctx.activeAgency.id\)/);assert.match(route,/\.eq\('role',d.expectedRole\)/);assert.match(route,/\.eq\('status',d.expectedStatus\)/);assert.match(sql,/REVOKE DELETE/);assert.match(sql,/WITH CHECK/);assert.match(sql,/ARRAY\['owner'\]/);
});
test('Settings optimistic concurrency and audit history avoid stale updates and metadata exposure',()=>{
 const route=read('app/api/settings/route.ts');const audit=read('lib/team/audit.ts');assert.match(route,/\.eq\('updated_at',version\)/);assert.match(audit,/\.eq\('agency_id',agencyId\)/);assert.match(audit,/select\('id,action,entity_type,created_at'/);assert.doesNotMatch(audit,/actor_user_id|metadata/);
});


test('Staff access grants allow only role and status and audit actual access changes',()=>{
 const sql=read('supabase/migrations/202611280006_staff_access_lockdown.sql');
 assert.match(sql,/REVOKE UPDATE ON TABLE public\.agency_memberships/);
 assert.match(sql,/GRANT UPDATE \(role,status\) ON TABLE public\.agency_memberships TO authenticated/);
 assert.match(sql,/staff_access_guard BEFORE UPDATE/);
 assert.match(sql,/staff_access_audit AFTER UPDATE/);
 assert.match(sql,/membership\.access_changed/);
});
