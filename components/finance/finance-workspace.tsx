
'use client';
import React,{useMemo,useRef,useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {Button} from '@/components/ui/button';
import {PageHeader} from '@/components/ui/page-header';
import {Surface} from '@/components/ui/surface';
import {AlertBanner} from '@/components/ui/alert-banner';
import {formatTndFromMillimes as money} from '@/lib/currency';
import {KINDS,METHODS,KIND_LABEL,METHOD_LABEL,amountFromInput,summarizeFinance,validateFinanceDraft,sameEntry,type FinanceBooking,type FinanceEntry,type Kind,type Method,type FinanceDraft} from '@/lib/finance/domain';
const FIELD='w-full min-h-10 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white';
export function FinanceWorkspace({agencyId,entries,bookings,limited,error}:{agencyId:string;entries:FinanceEntry[];bookings:FinanceBooking[];limited:boolean;error:string|null}){
 const router=useRouter();const [refreshing,startTransition]=useTransition();
 const [kind,setKind]=useState<Kind>('rental_payment'),[method,setMethod]=useState<Method>('cash'),[booking,setBooking]=useState(''),[amount,setAmount]=useState(''),[memo,setMemo]=useState('');
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[success,setSuccess]=useState(''),[search,setSearch]=useState(''),[filter,setFilter]=useState<Kind|'all'>('all'),[page,setPage]=useState(1);
 const pending=useRef<FinanceDraft|null>(null),lock=useRef(false);
 const [uncertain,setUncertain]=useState(false);
 const totals=useMemo(()=>summarizeFinance(entries,bookings),[entries,bookings]);
 const refs=useMemo(()=>new Map(bookings.map(b=>[b.id,b.reference_code])),[bookings]);
 const matches=entries.filter(e=>(filter==='all'||e.kind===filter)&&[e.memo,e.reservation_id?refs.get(e.reservation_id):'',KIND_LABEL[e.kind],METHOD_LABEL[e.method]].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
 const pages=Math.max(1,Math.ceil(matches.length/25)),current=Math.min(page,pages),rows=matches.slice((current-1)*25,current*25);
 const selected=bookings.find(b=>b.id===booking),balance=totals.balances.get(booking)??{rental:0,deposit:0};
 const candidates=bookings.filter(b=>kind==='rental_refund'||kind==='deposit_refunded'||['confirmed','active','completed'].includes(b.status));
 function refresh(){startTransition(()=>router.refresh());}
 async function submit(event:React.FormEvent){
  event.preventDefault();if(lock.current||error||limited)return;
  const draft=pending.current??validateFinanceDraft({requestId:crypto.randomUUID(),reservationId:kind==='expense'?null:booking,kind,amountMinor:amountFromInput(amount),method,memo});
  if(!draft){setMessage('Enter valid transaction details and a positive amount.');return;}
  pending.current=draft;lock.current=true;setBusy(true);setMessage('');setSuccess('');
  try{
   const response=await fetch('/api/payments',{method:'POST',headers:{'Content-Type':'application/json','x-expected-agency-id':agencyId},body:JSON.stringify(draft),cache:'no-store'});
   const result=await response.json().catch(()=>null) as {ok?:boolean;entry?:FinanceEntry;error?:string}|null;
   if(!response.ok||!result?.ok||!result.entry||result.entry.agency_id!==agencyId||!sameEntry(result.entry,draft)){
    setMessage(result?.error??'Save not confirmed. Retry the same request before recording another transaction.');
    if([400,403,409].includes(response.status)&&result?.ok===false){pending.current=null;setUncertain(false);refresh();}else setUncertain(true);
    return;
   }
   pending.current=null;setUncertain(false);setAmount('');setMemo('');setBooking('');setSuccess('Transaction recorded. No money was transferred by KIRALIS.');refresh();
  }catch{setUncertain(true);setMessage('Connection interrupted. Retry this exact entry before starting another.');}finally{lock.current=false;setBusy(false);}
 }
 const blocked=Boolean(error)||limited||busy||refreshing;
 const stats=[['Net rental payments',totals.rental],['Deposits held',totals.deposit],['Expenses recorded',totals.expenses],['Outstanding rental balance',totals.outstanding],['Net recorded cash movement',totals.netCash]] as const;
 return <div className="space-y-5">
 <PageHeader title="Payments" description="Record money received or paid outside KIRALIS. Track rental balances, deposits and expenses." action={<Button variant="secondary" disabled={busy||refreshing} onClick={refresh}>Refresh</Button>}/>
 {error?<AlertBanner variant="error">{error}</AlertBanner>:null}
 {limited?<AlertBanner variant="warning">The ledger or booking list exceeds the loaded record limit. Totals and new entries are disabled until complete data can be retrieved.</AlertBanner>:null}
 {success?<AlertBanner variant="success">{success}</AlertBanner>:null}
 <section aria-label="Recorded financial balances" className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 md:grid-cols-3 xl:grid-cols-5 dark:border-slate-800 dark:bg-slate-800">
 {stats.map(([label,value])=><div key={label} className="min-w-0 bg-white p-4 dark:bg-slate-900"><p className="text-xs text-slate-500 dark:text-slate-400">{label}</p><p className="mt-2 break-words text-xl font-semibold tabular-nums">{error||limited?'—':money(value)}</p></div>)}
 </section><p className="text-xs text-slate-500">All recorded history. Deposits are liabilities, not rental revenue. Outstanding excludes cancelled and unconfirmed bookings; recorded cash movement is not profit.</p>
 <div className="grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
 <Surface className="p-4"><h2 className="text-sm font-semibold">Record transaction</h2><p className="mt-1 text-xs text-slate-500">Use only after independently confirming the money movement. Do not enter card details.</p>
 <form onSubmit={submit} className="mt-4 space-y-3">
 {message?<AlertBanner variant="error">{message}</AlertBanner>:null}
 <fieldset disabled={blocked||uncertain} className="space-y-3">
 <label className="block text-xs font-medium">Type<select className={FIELD} value={kind} onChange={e=>{setKind(e.target.value as Kind);setBooking('');}}>{KINDS.map(k=><option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select></label>
 {kind!=='expense'?<label className="block text-xs font-medium">Reservation<select required className={FIELD} value={booking} onChange={e=>setBooking(e.target.value)}><option value="">Select reservation</option>{candidates.map(b=><option key={b.id} value={b.id}>{b.reference_code} · {b.status}</option>)}</select></label>:null}
 {selected&&!limited?<div className="rounded-md bg-slate-50 p-3 text-xs dark:bg-slate-950"><p>Booked rental: {money(selected.total_minor)}</p><p>Rental paid: {money(balance.rental)}</p><p>Deposit held: {money(balance.deposit)} / {money(selected.deposit_minor)}</p></div>:null}
 <label className="block text-xs font-medium">Amount (TND)<input required inputMode="decimal" className={FIELD} value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0.000"/></label>
 <label className="block text-xs font-medium">Method<select className={FIELD} value={method} onChange={e=>setMethod(e.target.value as Method)}>{METHODS.map(m=><option key={m} value={m}>{METHOD_LABEL[m]}</option>)}</select></label>
 <label className="block text-xs font-medium">{kind==='expense'?'Expense description':'Reference / note (optional)'}<textarea required={kind==='expense'} maxLength={240} className={FIELD} value={memo} onChange={e=>setMemo(e.target.value)}/></label>
 </fieldset>
 <Button type="submit" variant="primary" className="w-full" disabled={blocked}>{busy?'Recording…':uncertain?'Retry same entry':'Record transaction'}</Button>
 <p className="text-xs text-slate-500">Records cannot be edited or deleted. Refunds are separate entries.</p>
 </form></Surface>
 <Surface className="min-w-0 overflow-hidden"><div className="border-b border-slate-200 p-4 dark:border-slate-800"><h2 className="text-sm font-semibold">Transaction history</h2><div className="mt-3 flex flex-wrap gap-2"><input aria-label="Search transactions" placeholder="Search reference or description" className={FIELD+' flex-1'} value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/><select aria-label="Transaction type" className={FIELD+' sm:w-auto'} value={filter} onChange={e=>{setFilter(e.target.value as Kind|'all');setPage(1);}}><option value="all">All types</option>{KINDS.map(k=><option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select></div></div>
 <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="bg-slate-50 dark:bg-slate-950"><tr>{['Recorded (UTC)','Type','Booking','Method','Amount','Note'].map(h=><th scope="col" key={h} className="px-3 py-3 font-semibold">{h}</th>)}</tr></thead><tbody>{rows.map(e=><tr key={e.id} className="border-t border-slate-100 dark:border-slate-800"><td className="whitespace-nowrap px-3 py-3">{e.created_at.slice(0,16).replace('T',' ')}</td><td className="px-3 py-3">{KIND_LABEL[e.kind]}</td><td className="px-3 py-3">{e.reservation_id?refs.get(e.reservation_id)??e.reservation_id.slice(0,8):'—'}</td><td className="px-3 py-3">{METHOD_LABEL[e.method]}</td><td className="whitespace-nowrap px-3 py-3 font-semibold tabular-nums">{money(['rental_refund','deposit_refunded','expense'].includes(e.kind)?-e.amount_minor:e.amount_minor)}</td><td className="max-w-48 break-words px-3 py-3">{e.memo||'—'}</td></tr>)}</tbody></table></div>
 {!rows.length?<p className="p-6 text-center text-sm text-slate-500">{error?'Ledger unavailable.':search||filter!=='all'?'No matching transactions.':'No recorded transactions yet.'}</p>:null}
 <nav aria-label="Transaction pagination" className="flex items-center justify-between gap-2 border-t border-slate-200 p-3 text-xs dark:border-slate-800"><span>{matches.length} loaded matches · {current}/{pages}</span><div className="flex gap-2"><Button size="sm" disabled={current<=1} onClick={()=>setPage(current-1)}>Previous</Button><Button size="sm" disabled={current>=pages} onClick={()=>setPage(current+1)}>Next</Button></div></nav></Surface>
 </div></div>;
}
