
'use client';
import React,{useRef,useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {Button} from '@/components/ui/button';
import {PageHeader} from '@/components/ui/page-header';
import {Surface} from '@/components/ui/surface';
import {StatStrip} from '@/components/ui/stat-strip';
import {Search,Wallet} from 'lucide-react';
import {AlertBanner} from '@/components/ui/alert-banner';
import {formatTndFromMillimes as money} from '@/lib/currency';
import {KINDS,METHODS,KIND_LABEL,METHOD_LABEL,amountFromInput,validateFinanceDraft,sameEntry,type FinanceEntry,type Kind,type Method,type FinanceDraft} from '@/lib/finance/domain';
import {financePageHref,type FinancePageData,type FinanceQuery} from '@/lib/finance/pagination';
const FIELD='min-w-0 w-full min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white';
export function FinanceWorkspace({agencyId,entries,bookings,totals,count,page,query,error}:{agencyId:string;query:FinanceQuery}&FinancePageData){
 const router=useRouter();const [refreshing,startTransition]=useTransition();
 const [kind,setKind]=useState<Kind>('rental_payment'),[method,setMethod]=useState<Method>('cash'),[booking,setBooking]=useState(''),[amount,setAmount]=useState(''),[memo,setMemo]=useState('');
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[success,setSuccess]=useState(''),[search,setSearch]=useState(query.search),[filter,setFilter]=useState<Kind|'all'>(query.kind),[bookingSearch,setBookingSearch]=useState(query.bookingSearch);
 const pending=useRef<FinanceDraft|null>(null),lock=useRef(false);
 const [uncertain,setUncertain]=useState(false);
 const pages=Math.max(1,Math.ceil(count/25)),current=page,rows=entries;
 const selected=bookings.find(b=>b.id===booking),balance={rental:selected?.rental_paid??0,deposit:selected?.deposit_held??0};
 function navigate(next:FinanceQuery){if(lock.current||uncertain||refreshing)return;startTransition(()=>router.push(financePageHref(next)));}
 const candidates=bookings.filter(b=>kind==='rental_refund'||kind==='deposit_refunded'||['confirmed','active','completed'].includes(b.status));
 function refresh(){startTransition(()=>router.refresh());}
 async function submit(event:React.FormEvent){
  event.preventDefault();if(lock.current||error||refreshing)return;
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
 const blocked=Boolean(error)||busy||refreshing;
 const stats=[['Net rental payments',totals.rental],['Deposits held',totals.deposit],['Expenses recorded',totals.expenses],['Outstanding rental balance',totals.outstanding],['Net recorded cash movement',totals.netCash]] as const;
 return <div className="min-w-0 space-y-5 pb-6">
 <PageHeader title="Payments" description="Record money received or paid outside KIRALIS. Track rental balances, deposits and expenses." action={<Button variant="secondary" disabled={busy||refreshing} onClick={refresh}>Refresh</Button>}/>
 {error?<AlertBanner variant="error">{error}</AlertBanner>:null}
 {success?<AlertBanner variant="success">{success}</AlertBanner>:null}
 <section aria-label="Recorded financial balances"><StatStrip className="xl:grid-cols-5" items={stats.map(([label,value])=>({id:label,label,value:error?'—':money(value),note:'Recorded history',tone:'default'}))}/></section><p className="text-xs text-slate-500">All recorded history. Deposits are liabilities, not rental revenue. Outstanding excludes cancelled and unconfirmed bookings; recorded cash movement is not profit.</p>
 <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
 <Surface className="min-w-0 p-5"><div className="flex items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"><Wallet className="h-4 w-4" aria-hidden="true"/></span><h2 className="font-display text-base font-semibold">Record transaction</h2></div><p className="mt-1 text-xs text-slate-500">Use only after independently confirming the money movement. Do not enter card details.</p>
 <form onSubmit={submit} className="mt-4 space-y-3">
 {message?<AlertBanner variant="error">{message}</AlertBanner>:null}
 <fieldset disabled={blocked||uncertain} className="space-y-3">
 <label className="block space-y-1.5 text-xs font-semibold">Type<select className={FIELD} value={kind} onChange={e=>{setKind(e.target.value as Kind);setBooking('');}}>{KINDS.map(k=><option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select></label>
 {kind!=='expense'?<><div className="space-y-1.5"><label className="block text-xs font-semibold" htmlFor="finance-booking-search">Find reservation by reference</label><div className="flex gap-2"><input id="finance-booking-search" className={FIELD} maxLength={100} value={bookingSearch} onChange={e=>setBookingSearch(e.target.value)} placeholder="Booking reference"/><Button type="button" size="sm" variant="secondary" onClick={()=>navigate({...query,bookingSearch:bookingSearch.trim()})}>Find</Button></div><p className="text-xs text-slate-500">Showing up to 100 matching reservations. Search older bookings by reference.</p></div><label className="block space-y-1.5 text-xs font-semibold">Reservation<select required className={FIELD} value={booking} onChange={e=>setBooking(e.target.value)}><option value="">Select reservation</option>{candidates.map(b=><option key={b.id} value={b.id}>{b.reference_code} · {b.status}</option>)}</select></label></>:null}
 {selected?<div className="rounded-md bg-slate-50 p-3 text-xs dark:bg-slate-950"><p>Booked rental: {money(selected.total_minor)}</p><p>Rental paid: {money(balance.rental)}</p><p>Deposit held: {money(balance.deposit)} / {money(selected.deposit_minor)}</p></div>:null}
 <label className="block space-y-1.5 text-xs font-semibold">Amount (TND)<input required inputMode="decimal" className={FIELD} value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0.000"/></label>
 <label className="block space-y-1.5 text-xs font-semibold">Method<select className={FIELD} value={method} onChange={e=>setMethod(e.target.value as Method)}>{METHODS.map(m=><option key={m} value={m}>{METHOD_LABEL[m]}</option>)}</select></label>
 <label className="block space-y-1.5 text-xs font-semibold">{kind==='expense'?'Expense description':'Reference / note (optional)'}<textarea required={kind==='expense'} maxLength={240} className={FIELD} value={memo} onChange={e=>setMemo(e.target.value)}/></label>
 </fieldset>
 <Button type="submit" variant="primary" className="w-full" disabled={blocked}>{busy?'Recording…':uncertain?'Retry same entry':'Record transaction'}</Button>
 <p className="text-xs text-slate-500">Records cannot be edited or deleted. Refunds are separate entries.</p>
 </form></Surface>
 <Surface className="min-w-0 overflow-hidden"><div className="border-b border-slate-200 p-4 dark:border-slate-800"><h2 className="font-display text-base font-semibold">Transaction history</h2><div className="mt-3 flex flex-wrap gap-2"><div className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute start-3 top-3.5 h-4 w-4 text-slate-500" aria-hidden="true"/><input aria-label="Search transactions" placeholder="Search reference or description" className={FIELD+' ps-10'} value={search} maxLength={100} disabled={busy||uncertain||refreshing} onChange={e=>setSearch(e.target.value)}/></div><select aria-label="Transaction type" className={FIELD+' sm:w-auto'} value={filter} disabled={busy||uncertain||refreshing} onChange={e=>setFilter(e.target.value as Kind|'all')}><option value="all">All types</option>{KINDS.map(k=><option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select><Button type="button" variant="secondary" disabled={busy||uncertain||refreshing} onClick={()=>navigate({...query,page:1,search:search.trim(),kind:filter})}>Apply filters</Button></div></div>
 <div className="hidden overflow-x-auto lg:block"><table aria-label="Transaction history" className="w-full text-left text-xs"><thead className="bg-slate-50 dark:bg-slate-950"><tr>{['Recorded (UTC)','Type','Booking','Method','Amount','Note'].map(h=><th scope="col" key={h} className="px-3 py-3 font-semibold">{h}</th>)}</tr></thead><tbody>{rows.map(e=><tr key={e.id} className="border-t border-slate-100 dark:border-slate-800"><td className="whitespace-nowrap px-3 py-3">{e.created_at.slice(0,16).replace('T',' ')}</td><td className="px-3 py-3">{KIND_LABEL[e.kind]}</td><td className="px-3 py-3">{e.reservation_id?e.reference_code??e.reservation_id.slice(0,8):'—'}</td><td className="px-3 py-3">{METHOD_LABEL[e.method]}</td><td className="whitespace-nowrap px-3 py-3 font-semibold tabular-nums">{money(['rental_refund','deposit_refunded','expense'].includes(e.kind)?-e.amount_minor:e.amount_minor)}</td><td className="max-w-48 break-words px-3 py-3">{e.memo||'—'}</td></tr>)}</tbody></table></div>
 <div className="divide-y divide-slate-100 lg:hidden dark:divide-slate-800" aria-label="Transaction history mobile">{rows.map(e=><article key={e.id} className="space-y-3 p-4">
 <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><h3 className="font-semibold text-sm">{KIND_LABEL[e.kind]}</h3><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{e.created_at.slice(0,16).replace('T',' ')} UTC</p></div><p className="break-words font-display text-lg font-bold tabular-nums">{money(['rental_refund','deposit_refunded','expense'].includes(e.kind)?-e.amount_minor:e.amount_minor)}</p></div>
 <dl className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-950"><div><dt className="text-slate-500 dark:text-slate-400">Booking</dt><dd className="mt-1 break-words font-medium">{e.reservation_id?e.reference_code??e.reservation_id.slice(0,8):'—'}</dd></div><div><dt className="text-slate-500 dark:text-slate-400">Method</dt><dd className="mt-1 font-medium">{METHOD_LABEL[e.method]}</dd></div></dl>{e.memo?<p className="break-words text-sm text-slate-600 dark:text-slate-300">{e.memo}</p>:null}
 </article>)}</div>
 {!rows.length?<p className="p-6 text-center text-sm text-slate-500">{error?'Ledger unavailable.':query.search||query.kind!=='all'?'No matching transactions.':'No recorded transactions yet.'}</p>:null}
 <nav aria-label="Transaction pagination" className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 p-4 text-xs dark:border-slate-800"><span>{count} matching transactions · {current}/{pages}</span><div className="flex gap-2"><Button size="sm" disabled={current<=1||busy||uncertain||refreshing} onClick={()=>navigate({...query,page:current-1})}>Previous</Button><Button size="sm" disabled={current>=pages||busy||uncertain||refreshing} onClick={()=>navigate({...query,page:current+1})}>Next</Button></div></nav></Surface>
 </div></div>;
}
