import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=(p:string)=>fs.readFileSync(p,'utf8');
test('Shared UI uses explicit font families, mobile control sizing and reduced animation',()=>{
 const css=read('app/globals.css');assert.match(css,/"Public Sans Variable"/);assert.doesNotMatch(css,/--font-(display|mono): var\(--font-\1\)/);assert.match(css,/font-size: 16px/);
 const alert=read('components/ui/alert-banner.tsx');assert.match(alert,/dismissLabel = 'Dismiss'/);assert.doesNotMatch(alert,/motion\/react/);
 assert.doesNotMatch(read('components/ui/segmented-control.tsx'),/motion\/react/);assert.match(read('components/ui/button.tsx'),/min-h-11 sm:min-h-10/);
});
test('Workspace error fallback does not expose exception details and provides recovery',()=>{
 const src=read('app/error.tsx');assert.match(src,/onClick=\{reset\}/);assert.doesNotMatch(src,/error\.message|error\.stack|dangerouslySetInnerHTML/);assert.match(read('app/loading.tsx'),/role="status"/);
});
test('Applied optimization migration preserves policies and adds exactly sixteen indexes',()=>{
 const sql=read('supabase/migrations/20261128164046_kiralis_fk_indexes_and_rls_initplan.sql');assert.equal((sql.match(/CREATE INDEX IF NOT EXISTS/g)||[]).length,16);assert.equal((sql.match(/ALTER POLICY/g)||[]).length,4);assert.equal((sql.match(/SELECT auth.uid\(\)/g)||[]).length,4);assert.doesNotMatch(sql,/DROP (?:INDEX|POLICY|TABLE)|DISABLE ROW LEVEL SECURITY/i);
});
