import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {isReceiptId,receiptColumns,renewalMessage} from './saas/domain';
const read=(p:string)=>fs.readFileSync(p,'utf8');
const sql=read('supabase/migrations/20261128192000_subscription_receipts_reminders_mfa.sql');
test('Receipt history is restricted to owners, excludes sensitive fields and cannot be changed by clients',()=>{assert.match(sql,/subscription_receipt_owner_read/);assert.match(sql,/ARRAY\['owner'\]/);assert.doesNotMatch(receiptColumns,/recorded_by|external_reference/);assert.ok(isReceiptId('00000000-0000-4000-8000-000000000001'));assert.equal(isReceiptId('../other'),false);assert.match(read('app/settings/subscription/receipts/[id]/page.tsx'),/activeMembership.role!=='owner'/);assert.match(read('lib/saas/server.ts'),/eq\('agency_id',agencyId\)\.eq\('id',id\)/);});
test('Admin RPC authorization requires signed AAL2, including old privileged functions',()=>{assert.match(sql,/CREATE OR REPLACE FUNCTION kiralis_private.is_platform_administrator/);assert.match(sql,/auth.jwt\(\)->>'aal'/);assert.match(sql,/='aal2'/);assert.match(read('lib/saas/server.ts'),/currentLevel==='aal2'/);assert.match(read('components/commercial/admin-mfa.tsx'),/challengeAndVerify/);});
test('Renewal notices consider prepaid terms and do not promise email delivery',()=>{assert.match(sql,/greatest\(s.trial_ends_at,COALESCE\(s.paid_ends_at,s.trial_ends_at\)\)/);assert.match(sql,/interval '7 days'/);assert.match(renewalMessage({due_at:'2026-12-28T00:00:00Z',kind:'overdue',term:'trial'}),/Free trial ended/);assert.match(read('components/commercial/renewal-queue.tsx'),/no emails sent/);});
