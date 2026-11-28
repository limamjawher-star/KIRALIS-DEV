// Built application only. No production URL, cookies, secrets, or mutations.
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {cpSync,existsSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';

const origin='http://localhost:4173';
const profile=mkdtempSync(join(tmpdir(),'kiralis-browser-'));
const env={...process.env,NODE_ENV:'production',HOSTNAME:'localhost',PORT:'4173'};
for(const key of Object.keys(env))if(/SUPABASE|GEMINI|KIRALIS_ENABLE_GEMINI/i.test(key))delete env[key];
cpSync('.next/static','.next/standalone/.next/static',{recursive:true});
if(existsSync('public'))cpSync('public','.next/standalone/public',{recursive:true});
let server,chrome,socket;
let logs='';
let httpChecks=0,browserChecks=0;
const errors=[];
const pending=new Map();
let seq=0;
function runCommand(method,params={}){
 return new Promise((resolve,reject)=>{
  const id=++seq;const timeout=setTimeout(()=>{pending.delete(id);reject(Error('CDP timed out: '+method));},10000);
  pending.set(id,{resolve,reject,timeout});
  socket.send(JSON.stringify({id,method,params}));
 });
}
async function until(fn,label,ms=15000){
 const end=Date.now()+ms;let last;
 while(Date.now()<end){try{last=await fn();if(last)return last;}catch(e){last=e;}await sleep(150);}
 throw Error('Timed out: '+label+' '+String(last??''));
}
async function request(path,options={}){
 const start=performance.now();
 const r=await fetch(origin+path,{...options,redirect:'manual',signal:AbortSignal.timeout(12000)});
 const ttfb=performance.now()-start;const bytes=await r.arrayBuffer();
 return {r,body:new TextDecoder().decode(bytes),size:bytes.byteLength,ttfb,elapsed:performance.now()-start};
}
function noStore(r){assert.match(r.headers.get('cache-control')??'',/no-store/i);}
const pages=[
 ['/welcome','Make every rental run smoothly.'],
 ['/pricing','Straightforward pricing.'],
 ['/login','Sign in'],
 ['/signup','Create account'],
 ['/forgot-password','Forgot password'],
 ['/verify-email','Verify your email'],
 ['/reset-password','Reset password']
];
function sample(values,q){const sorted=[...values].sort((a,b)=>a-b);return Math.round(sorted[Math.ceil(sorted.length*q)-1]);}
async function evaluate(expression){const result=await runCommand('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error('Browser evaluation failed');return result.result.value;}
async function pageReady(path){await until(()=>evaluate('document.readyState==="complete" && location.pathname==='+JSON.stringify(path)+' && !!document.querySelector("h1") && !document.body.innerText.includes("Loading workspace…")'),path);await evaluate('document.fonts.ready.then(()=>true)');}
async function navigate(path){const result=await runCommand('Page.navigate',{url:origin+path});assert.ok(!result.errorText,result.errorText);await pageReady(new URL(path,origin).pathname);}
async function clickLink(href,destination){await evaluate('document.querySelector('+JSON.stringify('a[href="'+href+'"]')+').click()');await pageReady(destination);browserChecks++;}
try{
 server=spawn('node',['.next/standalone/server.js'],{env,stdio:['ignore','pipe','pipe']});
 server.stdout.on('data',d=>{logs=(logs+d).slice(-5000);});
 server.stderr.on('data',d=>{logs=(logs+d).slice(-5000);});
 await until(async()=>{const r=await request('/welcome');return r.r.status===200;},'production server',30000);
 for(const [path,heading] of pages){const x=await request(path);assert.equal(x.r.status,200,path);assert.ok(x.body.includes(heading),path);assert.match(x.r.headers.get('content-type')??'',/text\/html/);assert.equal(x.r.headers.get('x-content-type-options'),'nosniff');assert.match(x.r.headers.get('content-security-policy')??'',/frame-ancestors 'self'/);httpChecks++;}
 for(const path of ['/','/vehicles','/reservations','/customers','/calendar','/finance','/payments','/settings/subscription','/settings/data','/settings/support','/platform-admin','/welcome/private']){
  const x=await request(path);assert.ok([307,308].includes(x.r.status),path+' '+x.r.status);const target=new URL(x.r.headers.get('location'),origin);assert.equal(target.origin,origin);assert.equal(target.pathname,'/login');noStore(x.r);httpChecks++;
 }
 for(const path of ['/api/agency/export','/api/support','/api/platform-admin/support','/api/platform-admin/subscriptions','/api/settings','/api/reservations']){
  const x=await request(path,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});assert.equal(x.r.status,503,path);noStore(x.r);assert.equal(JSON.parse(x.body).ok,false);httpChecks++;
 }
 const health=await request('/api/health/supabase');assert.equal(health.r.status,503);assert.deepEqual(JSON.parse(health.body),{ok:false,connection:{reachable:false}});noStore(health.r);httpChecks++;
 for(const path of ['/login?next=%2Fvehicles&next=%2Fcustomers','/login?error=constructor&message=toString','/forgot-password?error=__proto__','/verify-email?email=a%40example.invalid&email=b%40example.invalid']){
  const x=await request(path);assert.equal(x.r.status,200,path);assert.doesNotMatch(x.body,/Internal Server Error/);httpChecks++;
 }
 const benchmark=[];
 for(const [path] of pages.slice(0,4)){
  await request(path);const elapsed=[],ttfb=[],sizes=[];
  for(let i=0;i<10;i++){const x=await request(path);assert.equal(x.r.status,200,path);elapsed.push(x.elapsed);ttfb.push(x.ttfb);sizes.push(x.size);}
  const result={path,samples:10,median_ms:sample(elapsed,.5),p95_ms:sample(elapsed,.95),median_ttfb_ms:sample(ttfb,.5),html_bytes:Math.max(...sizes)};
  // Generous smoke-test ceilings, not production SLOs.
  assert.ok(result.p95_ms<5000,path+' local latency budget');assert.ok(result.html_bytes<1_000_000,path+' HTML budget');benchmark.push(result);
 }
 console.log('KIRALIS_HTTP_PASS '+httpChecks);
 console.log('KIRALIS_HTTP_BENCHMARK '+JSON.stringify(benchmark));
 const chromePath=['google-chrome','google-chrome-stable','chromium','chromium-browser'].map(name=>spawnSync('which',[name],{encoding:'utf8'}).stdout?.trim()).find(Boolean);
 assert.ok(chromePath,'Runner requires Chrome/Chromium');
 console.log('KIRALIS_BROWSER_VERSION '+spawnSync(chromePath,['--version'],{encoding:'utf8'}).stdout.trim());
 // Isolated CI browser on loopback only; no real accounts or external test targets.
 chrome=spawn(chromePath,['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
 const port=await until(()=>existsSync(join(profile,'DevToolsActivePort'))&&readFileSync(join(profile,'DevToolsActivePort'),'utf8').split('\n')[0],'Chrome debugging port');
 const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 const target=targets.find(t=>t.type==='page');assert.ok(target?.webSocketDebuggerUrl,'Chrome page target');
 socket=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
 socket.addEventListener('message',event=>{
  const msg=JSON.parse(String(event.data));
  if(msg.id){const p=pending.get(msg.id);if(!p)return;pending.delete(msg.id);clearTimeout(p.timeout);if(msg.error)p.reject(Error(msg.error.message));else p.resolve(msg.result);}
  if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.text);
 });
 await runCommand('Page.enable');await runCommand('Runtime.enable');
 const browserMetrics=[];
 for(const width of [360,390,768,1440]){
  await runCommand('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  for(const [path,heading] of pages.slice(0,4)){
   await navigate(path);
   const d=await evaluate('({heading:document.querySelector("h1").innerText,lang:document.documentElement.lang,width:innerWidth,scroll:document.documentElement.scrollWidth,text:document.body.innerText,nav:performance.getEntriesByType("navigation")[0]?.duration??0})');
   assert.ok(d.heading.replace(/\s+/g,' ').includes(heading),path+' '+d.heading);
   assert.equal(d.lang,'en');assert.equal(d.width,width);assert.ok(d.scroll<=width+2,path+' horizontal overflow '+d.scroll+' at '+width);
   if(path==='/welcome'||path==='/pricing'||path==='/signup'){
    const visible=d.text.replace(/\s+/g,' ').trim();
    assert.match(visible,/\b49\b/,path+' monthly price at '+width+'px: '+visible.slice(0,600));
    assert.match(visible,/\b490\b/,path+' annual price at '+width+'px: '+visible.slice(0,600));
    assert.match(visible,/first\s+month\s+free/i,path+' free trial at '+width+'px: '+visible.slice(0,600));
   }
   browserChecks++;
   if(width===390||width===1440)browserMetrics.push({path,width,navigation_ms:Math.round(d.nav)});
  }
 }
 await navigate('/welcome');await clickLink('/pricing','/pricing');await clickLink('/signup','/signup');await clickLink('/login','/login');
 await until(()=>evaluate('!!document.querySelector("button[aria-label*=theme]")'),'theme control');
 const initial=await evaluate('document.documentElement.classList.contains("dark")');
 await evaluate('document.querySelector("button[aria-label*=theme]").click()');
 await until(()=>evaluate('document.documentElement.classList.contains("dark")!=='+initial),'theme toggle');
 await navigate('/login');assert.equal(await evaluate('document.documentElement.classList.contains("dark")'),!initial);browserChecks++;
 await runCommand('Page.navigate',{url:origin+'/platform-admin'});await pageReady('/login');await until(()=>evaluate('new URLSearchParams(location.search).get("next")==="/platform-admin"'),'protected redirect destination');browserChecks++;
 assert.deepEqual(errors,[],'Uncaught browser exceptions');
 console.log('KIRALIS_BROWSER_PASS '+browserChecks);
 console.log('KIRALIS_BROWSER_BENCHMARK '+JSON.stringify(browserMetrics));
}catch(error){console.error('KIRALIS_SMOKE_FAILURE',error.stack??error.message);console.error('Local server log tail:',logs);process.exitCode=1;}
finally{
 for(const p of pending.values())clearTimeout(p.timeout);
 socket?.close();chrome?.kill();server?.kill();await sleep(400);
 try{rmSync(profile,{recursive:true,force:true});}catch{}
}
