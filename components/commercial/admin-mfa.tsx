'use client';
import {useState,useRef} from 'react';
import {createSupabaseBrowserClient} from '@/lib/supabase/browser';
import type {SupabasePublicEnv} from '@/lib/supabase/env';
import {Button} from '@/components/ui/button';

type Factor={id:string;label:string};
export function AdminMfa({env}:{env:SupabasePublicEnv|null}){
 const [factors,setFactors]=useState<Factor[]>([]),[loaded,setLoaded]=useState(false),[factor,setFactor]=useState(''),[secret,setSecret]=useState(''),[code,setCode]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const lock=useRef(false);
 async function run(action:()=>Promise<void>){
  if(lock.current||!env)return;lock.current=true;setBusy(true);setError('');
  try{await action();}catch{setError('Authenticator operation could not be confirmed. Check your session and try again.');}finally{lock.current=false;setBusy(false);}
 }
 const client=()=>createSupabaseBrowserClient(env);
 function load(){void run(async()=>{const {data,error}=await client().auth.mfa.listFactors();if(error)throw error;const verified=data.totp.filter(f=>f.status==='verified').map((f,i)=>({id:f.id,label:f.friendly_name||'Authenticator '+(i+1)}));setFactors(verified);setFactor(verified[0]?.id??'');setLoaded(true);});}
 function enroll(){void run(async()=>{const {data,error}=await client().auth.mfa.enroll({factorType:'totp'});if(error||!data)throw error??new Error('Enrollment unavailable');setFactor(data.id);setSecret(data.totp.secret);});}
 function verify(e:React.FormEvent<HTMLFormElement>){e.preventDefault();if(!factor||!/^\d{6}$/.test(code))return;void run(async()=>{const {error}=await client().auth.mfa.challengeAndVerify({factorId:factor,code});if(error){setCode('');setError('Verification failed. Enter a current code from your authenticator.');return;}setSecret('');setCode('');window.location.reload();});}
 return <section className="mx-auto max-w-lg space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"><h2 className="font-display text-xl font-semibold">Administrator two-factor verification</h2><p className="text-sm text-slate-600 dark:text-slate-300">Commercial administration requires an AAL2 session. Use a time-based authenticator app. Never share your setup key or code.</p>
 {!env?<p role="alert">Authentication configuration unavailable.</p>:!loaded?<Button onClick={load} disabled={busy} variant="primary">Continue to verification</Button>:null}
 {loaded&&!factors.length&&!secret?<div className="space-y-2"><p className="text-sm">No verified authenticator found. During trusted initial setup, add a time-based account in your authenticator app. If setup was interrupted, ask the project operator to review incomplete factors.</p><Button onClick={enroll} disabled={busy} variant="primary">Set up authenticator</Button></div>:null}
 {secret?<div className="rounded-lg border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-800 dark:bg-indigo-950/40"><p className="text-xs font-semibold">Private setup key · enter manually in your authenticator app (time-based)</p><code className="mt-2 block break-all text-sm">{secret}</code><p className="mt-2 text-xs">Do not store this key in screenshots, messages or GitHub.</p></div>:null}
 {factor?<form onSubmit={verify} className="space-y-3">{factors.length>1?<label className="block text-sm">Authenticator<select className="mt-1 w-full rounded-lg border bg-transparent p-2" value={factor} disabled={busy} onChange={e=>{setFactor(e.target.value);setCode('');}}>{factors.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label>:null}<label className="block text-sm font-medium">Six-digit code<input className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono dark:border-slate-700 dark:bg-slate-950" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={code} disabled={busy} onChange={e=>setCode(e.target.value.replace(/\D/g,''))}/></label><Button type="submit" variant="primary" disabled={busy||code.length!==6}>Verify and open administration</Button></form>:null}
 {error?<p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>:null}<p className="text-xs text-slate-500">Lost device? Contact the trusted project operator. No bypass or recovery codes are issued by KIRALIS.</p></section>;
}
