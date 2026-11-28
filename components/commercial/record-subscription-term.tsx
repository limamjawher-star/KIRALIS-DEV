'use client';
import {useState,useRef} from 'react';
import {useRouter} from 'next/navigation';
import {Button} from '@/components/ui/button';
import {KIRALIS_OFFER} from '@/lib/subscription';
import type {PaidPlan,SubscriptionRow} from '@/lib/saas/domain';
export function RecordSubscriptionTerm({row}:{row:SubscriptionRow}){
 const [plan,setPlan]=useState<PaidPlan>(row.paid_plan??'monthly'),[reference,setReference]=useState(''),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[done,setDone]=useState(false);
 const lock=useRef(false);const router=useRouter();
 async function submit(e:React.FormEvent<HTMLFormElement>){
 e.preventDefault();if(lock.current||!confirmed||done)return;lock.current=true;setBusy(true);setMessage('');
 try{const res=await fetch('/api/platform-admin/subscriptions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({agencyId:row.agency_id,version:row.version,plan,reference,confirmed})});const result=await res.json();if(!res.ok||!result.ok){setMessage(result.error||'Term not confirmed. Reload before retrying.');setDone(true);return;}setMessage('Term recorded.');setDone(true);router.refresh();}
 catch{setMessage('Connection interrupted. Reload and check history before retrying.');setDone(true);}finally{lock.current=false;setBusy(false);}
 }
 const field='mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950';
 return <form onSubmit={submit} className="space-y-3 rounded-lg border border-slate-200 p-4 dark:border-slate-700"><h3 className="text-sm font-semibold">Record a paid term</h3><fieldset disabled={busy||done} className="space-y-3"><div className="grid gap-3 sm:grid-cols-2"><label className="block text-xs font-semibold">Billing term<select className={field} value={plan} onChange={e=>setPlan(e.target.value as PaidPlan)}><option value="monthly">Monthly · {KIRALIS_OFFER.monthly} TND</option><option value="annual">Annual · {KIRALIS_OFFER.annual} TND</option></select></label><label className="block text-xs font-semibold">External receipt reference<input required minLength={3} maxLength={80} className={field} value={reference} onChange={e=>setReference(e.target.value)} placeholder="Invoice / receipt reference"/></label></div><label className="flex items-start gap-2 text-xs"><input type="checkbox" required checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} className="mt-0.5 h-4 w-4 accent-indigo-600"/>I independently confirmed receipt of the full amount. Do not enter card or bank details.</label></fieldset><Button type="submit" disabled={busy||done||!confirmed} variant="primary">{busy?'Recording…':'Record paid term'}</Button>{message?<p role="status" className="text-xs text-slate-600 dark:text-slate-300">{message} {done?<button type="button" className="underline" onClick={()=>window.location.reload()}>Reload</button>:null}</p>:null}</form>;
}
