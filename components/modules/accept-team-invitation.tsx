'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';

export function AcceptTeamInvitation({token,email}:{token:string;email:string}){
  const router=useRouter();
  const [busy,setBusy]=React.useState(false);
  const [error,setError]=React.useState('');
  const [accepted,setAccepted]=React.useState(false);
  const busyRef=React.useRef(false);
  React.useEffect(()=>{
    // Remove bearer token from visible history after the client receives it.
    // Original email/copy link can be reopened if the page is refreshed.
    window.history.replaceState(window.history.state,'','/team/accept');
  },[]);
  async function submit(event:React.FormEvent){
    event.preventDefault();
    if(busyRef.current||accepted)return;
    busyRef.current=true;setBusy(true);setError('');
    try{
      const res=await fetch('/api/team/accept',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({token}),
      });
      const data=await res.json().catch(()=>null) as {
        ok?:boolean;error?:string;agencyId?:string;
      }|null;
      if(!res.ok||!data?.ok){
        setError(data?.error??'Unable to accept invitation.');
        return;
      }
      setAccepted(true);
      router.replace('/');
      router.refresh();
    }catch{setError('Connection error. Please try again.');}
    finally{busyRef.current=false;setBusy(false);}
  }
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F3F5F9] px-4 py-10 dark:bg-[#080E18]">
      <section className="w-full max-w-[440px] rounded-2xl border border-slate-200 bg-white p-7 shadow-[0_18px_48px_-28px_rgba(15,23,42,.3)] dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
          <ShieldCheck className="h-6 w-6"/>
        </div>
        <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">Join your rental agency</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          This invitation must match the verified email address on your KIRALIS account.
        </p>
        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Signed in as</p>
          <p className="mt-1 break-all text-sm font-semibold text-slate-900 dark:text-white">{email}</p>
        </div>
        {error?<p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">{error}</p>:null}
        {accepted?<div role="status" className="mt-4 flex items-center gap-2 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="h-4 w-4"/>Accepted. Opening your workspace…
        </div>:null}
        <form onSubmit={submit} className="mt-5">
          <button type="submit" disabled={busy||accepted}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white hover:bg-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-40">
            {busy?<Loader2 className="h-4 w-4 animate-spin"/>:null}
            {busy?'Checking invitation…':'Accept invitation'}
          </button>
        </form>
        <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
          Wrong account? <Link href="/login" className="font-semibold text-indigo-700 hover:underline dark:text-indigo-300">Sign in with the invited email</Link>.
        </p>
      </section>
    </main>
  );
}
