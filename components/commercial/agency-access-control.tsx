'use client';
import {useState,useRef} from 'react';
import {useRouter} from 'next/navigation';
import {Button} from '@/components/ui/button';
import type {SubscriptionRow} from '@/lib/saas/domain';
export function AgencyAccessControl({row,enforcement}:{row:SubscriptionRow;enforcement:boolean}){
 const [confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[done,setDone]=useState(false);const lock=useRef(false);const router=useRouter();
 const next=row.approval_status==='approved'?'suspended':'approved';
 const title=next==='suspended'?'Suspend agency':row.approval_status==='pending'?'Approve agency':'Resume agency';
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();if(!confirmed||lock.current||done)return;lock.current=true;setBusy(true);setMessage('');
 try{const response=await fetch('/api/platform-admin/agency-status',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({agencyId:row.agency_id,version:row.version,status:next,confirmed})});const result=await response.json();setDone(true);if(!response.ok||!result.ok){setMessage(result.error||'Reload before retrying.');return;}setMessage('Status recorded.');router.refresh();}catch{setDone(true);setMessage('Connection interrupted. Reload to check the recorded status.');}finally{lock.current=false;setBusy(false);}}
 return <form onSubmit={submit} className="mt-4 space-y-3 rounded-lg border border-slate-200 p-4 dark:border-slate-700"><h4 className="text-sm font-semibold">{title}</h4><p className="text-xs text-slate-500 dark:text-slate-400">{row.approval_status==='pending'?'Approval starts a full free month.':next==='suspended'?(enforcement?'Suspension stops business writes; existing authorized records remain readable.':'Suspension is recorded but writes remain available in monitoring mode.'):'Resumption does not reset trial or paid dates.'}</p><label className="flex items-start gap-2 text-xs"><input type="checkbox" required checked={confirmed} disabled={busy||done} onChange={e=>setConfirmed(e.target.checked)} className="mt-0.5 h-4 w-4 accent-indigo-600"/>Confirm agency status change</label><Button type="submit" variant="secondary" disabled={!confirmed||busy||done}>{busy?'Saving…':title}</Button>{message?<p role="status" className="text-xs">{message} {done?<button type="button" className="underline" onClick={()=>window.location.reload()}>Reload</button>:null}</p>:null}</form>;
}
