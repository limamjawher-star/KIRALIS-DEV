
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {trustedMutationOrigin,readBoundedJson,bodyError} from './request-security';
import {getSupabaseEnv} from '@/lib/supabase/env';
const url='https://kiralis.example/api/payments';
test('Origin checks fail closed on missing, cross-site, scheme mismatch and spoofed forwarded host',()=>{
 const check=(h:Record<string,string>)=>trustedMutationOrigin(new Headers({host:'kiralis.example',...h}),url);
 assert.equal(check({origin:'https://kiralis.example'}),true);
 assert.equal(check({}),false);
 assert.equal(check({origin:'null'}),false);
 assert.equal(check({origin:'http://kiralis.example'}),false);
 assert.equal(check({origin:'https://evil.example','x-forwarded-host':'evil.example'}),false);
 assert.equal(check({origin:'https://kiralis.example','sec-fetch-site':'cross-site'}),false);
});
test('Bounded JSON measures streamed UTF-8 bytes and rejects oversized, invalid and non-JSON input',async()=>{
 const make=(body:string,contentType='application/json')=>new Request(url,{method:'POST',headers:{'content-type':contentType},body});
 assert.deepEqual(await readBoundedJson(make('{"n":1}'),32),{n:1});
 await assert.rejects(readBoundedJson(make('{"x":"ééé"}'),10),e=>bodyError(e).status===413);
 await assert.rejects(readBoundedJson(make('no'),32),e=>bodyError(e).status===400);
 await assert.rejects(readBoundedJson(make('{}','text/plain'),32),e=>bodyError(e).status===415);
 const stream=new ReadableStream<Uint8Array>({start(c){c.enqueue(new Uint8Array(6));c.enqueue(new Uint8Array(6));c.close();}});
 const request=new Request(url,{method:'POST',headers:{'content-type':'application/json'},body:stream,duplex:'half'} as RequestInit);
 await assert.rejects(readBoundedJson(request,10),e=>bodyError(e).status===413);
});
test('Legacy service role and malformed JWTs cannot enter public configuration',()=>{
 const jwt=(role:string)=>'eyJhbGciOiJIUzI1NiJ9.'+Buffer.from(JSON.stringify({role})).toString('base64url')+'.signature';
 const env=(key:string)=>({NEXT_PUBLIC_SUPABASE_URL:'https://demo.supabase.co',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:key});
 assert.throws(()=>getSupabaseEnv(env(jwt('service_role'))),/secret key/);
 assert.throws(()=>getSupabaseEnv(env('eyJ.invalid.signature')),/secret key/);
 assert.equal(getSupabaseEnv(env(jwt('anon'))).publishableKey,jwt('anon'));
});
test('Booking reads and writes detect stale agency context before pricing or mutation',()=>{
 for(const path of ['app/api/reservations/route.ts','app/api/reservations/quote/route.ts','app/api/reservations/[id]/route.ts']){
 const src=fs.readFileSync(path,'utf8');assert.match(src,/x-expected-agency-id/);assert.match(src,/readBoundedJson\(request,/);
 }
 const ui=fs.readFileSync('components/reservations/reservations-workspace.tsx','utf8');assert.equal((ui.match(/'x-expected-agency-id': agency.id/g)||[]).length,3);
});
test('Public health endpoint avoids database probes and internal diagnostics',()=>{
 const src=fs.readFileSync('app/api/health/supabase/route.ts','utf8');assert.doesNotMatch(src,/verifySupabaseConnection|\.from\(/);assert.match(src,/AbortSignal.timeout\(4000\)/);assert.match(src,/30000/);
});


test('Administrative and onboarding routes cap streamed JSON before validation or writes',()=>{
 for(const path of ["app/api/team/members/[id]/route.ts","app/api/settings/route.ts","app/api/team/invitations/route.ts","app/api/team/accept/route.ts","app/api/onboarding/agency/route.ts"]){
 const src=fs.readFileSync(path,'utf8');assert.match(src,/readBoundedJson\(request,\d+\)/,path);assert.match(src,/bodyError\(error\)/,path);assert.doesNotMatch(src,/await request\.(json|text)\(\)/,path);
 }
});


test('Fleet, customer, driver, contract and handover JSON writes use byte-bounded parsing',()=>{
 for(const path of ["app/api/agency/select/route.ts","app/api/customers/route.ts","app/api/customers/[id]/route.ts","app/api/vehicles/route.ts","app/api/vehicles/[id]/route.ts","app/api/vehicles/[id]/seasonal-rates/route.ts","app/api/vehicles/[id]/seasonal-rates/[rateId]/route.ts","lib/drivers/server.ts","app/api/contracts/route.ts","app/api/handovers/route.ts"]){const src=fs.readFileSync(path,'utf8');assert.match(src,/await readBoundedJson\(request,\d+\)/,path);assert.doesNotMatch(src,/await request\.(json|text)\(\)/,path);}
});
test('Contract and handover lists detect provider row truncation and use stable order',()=>{
 for(const path of ['app/api/contracts/route.ts','app/api/handovers/route.ts','lib/contracts/server.ts','lib/handovers/server.ts']){const src=fs.readFileSync(path,'utf8');assert.match(src,/count:'exact'/,path);assert.match(src,/count===null/,path);assert.match(src,/\.order\('id'\)/,path);}
});
