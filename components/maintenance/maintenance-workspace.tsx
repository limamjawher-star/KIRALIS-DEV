
'use client';
import React,{useMemo,useRef,useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {Button} from '@/components/ui/button';
import {Surface} from '@/components/ui/surface';
import {PageHeader} from '@/components/ui/page-header';
import {AlertBanner} from '@/components/ui/alert-banner';
import {formatTndFromMillimes as money} from '@/lib/currency';
import {validateMaintenance,sameMaintenance,jobsFromEvents,dueState,linkedExpenseTotal,type Draft,type MaintenanceEvent,type Expense,type Kind} from '@/lib/maintenance/domain';
import type {VehicleRecord} from '@/lib/vehicles/types';
const FIELD='min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900';
export function MaintenanceWorkspace({agencyId,vehicles,today,events,expenses,error,limited}:{agencyId:string;vehicles:VehicleRecord[];today:string;events:MaintenanceEvent[];expenses:Expense[];error:string|null;limited:boolean}){
 const router=useRouter();const [refreshing,startTransition]=useTransition();
 const [kind,setKind]=useState<Kind>('schedule'),[vehicle,setVehicle]=useState(''),[schedule,setSchedule]=useState(''),[title,setTitle]=useState(''),[date,setDate]=useState(''),[dueKm,setDueKm]=useState(''),[observed,setObserved]=useState(''),[provider,setProvider]=useState(''),[notes,setNotes]=useState(''),[expense,setExpense]=useState('');
 const [busy,setBusy]=useState(false),[uncertain,setUncertain]=useState(false),[message,setMessage]=useState(''),[success,setSuccess]=useState(''),[filter,setFilter]=useState('all'),[search,setSearch]=useState(''),[page,setPage]=useState(1);
 const pending=useRef<Draft|null>(null),lock=useRef(false);
 const byVehicle=useMemo(()=>new Map(vehicles.map(v=>[v.id,v])),[vehicles]);
 const byExpense=useMemo(()=>new Map(expenses.map(e=>[e.id,e])),[expenses]);
 const jobs=useMemo(()=>jobsFromEvents(events),[events]);
 const available=jobs.filter(j=>!j.resolution);
 const status=(j:typeof jobs[number])=>dueState(j,today,byVehicle.get(j.schedule.vehicle_id)?.odometer_km??null);
 const used=new Set(events.map(e=>e.expense_id).filter(Boolean));
 const label=(id:string)=>{const v=byVehicle.get(id);return v? v.brand+' '+v.model+' · '+v.plate_number:id.slice(0,8);};
 const visible=jobs.filter(j=>(filter==='all'||status(j)===filter)&&[j.schedule.title,label(j.schedule.vehicle_id),j.schedule.provider,j.resolution?.provider].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
 const pages=Math.max(1,Math.ceil(visible.length/25)),current=Math.min(page,pages),rows=visible.slice((current-1)*25,current*25);
 const selected=available.find(j=>j.schedule.id===schedule);
 const blocked=Boolean(error)||limited||busy||refreshing;
 function refresh(){startTransition(()=>router.refresh());}
 function reset(){setVehicle('');setSchedule('');setTitle('');setDate('');setDueKm('');setObserved('');setProvider('');setNotes('');setExpense('');}
 async function submit(e:React.FormEvent){
 e.preventDefault();if(lock.current||error||limited)return;
 const draft=pending.current??validateMaintenance({requestId:crypto.randomUUID(),vehicleId:kind==='schedule'?vehicle:selected?.schedule.vehicle_id,kind,scheduleId:kind==='schedule'?null:schedule,title:kind==='schedule'?title:selected?.schedule.title,dueDate:kind==='schedule'&&date?date:null,dueKm:kind==='schedule'&&dueKm!==''?Number(dueKm):null,observedKm:kind==='complete'&&observed!==''?Number(observed):null,provider,notes,expenseId:kind==='complete'&&expense?expense:null});
 if(!draft){setMessage('Complete the required fields, including a due date or mileage for a schedule.');return;}
 pending.current=draft;lock.current=true;setBusy(true);setMessage('');setSuccess('');
 try{const response=await fetch('/api/maintenance',{method:'POST',headers:{'Content-Type':'application/json','x-expected-agency-id':agencyId},body:JSON.stringify(draft)});const result=await response.json().catch(()=>null) as {ok?:boolean;event?:MaintenanceEvent;error?:string}|null;
 if(!response.ok||!result?.ok||!result.event||result.event.agency_id!==agencyId||!sameMaintenance(result.event,draft)){
 setMessage(result?.error||'Save not confirmed. Retry the same entry.');
 if([400,403,409].includes(response.status)&&result?.ok===false){pending.current=null;setUncertain(false);refresh();}else setUncertain(true);return;}
 pending.current=null;setUncertain(false);reset();setSuccess('Maintenance record saved. Fleet status and mileage are unchanged.');refresh();
 }catch{setUncertain(true);setMessage('Connection interrupted. Retry the same entry.');}finally{lock.current=false;setBusy(false);}
 }
 const cards=[['Open schedules',String(available.length)],['Due / overdue',String(available.filter(j=>['due','overdue'].includes(status(j))).length)],['Vehicles in maintenance',String(vehicles.filter(v=>v.status==='maintenance').length)],['Linked expenses',money(linkedExpenseTotal(events,expenses))]];
 return <section className="space-y-4">
 <PageHeader title="Maintenance" description="Schedule services, record repairs and track linked expenses." action={<Button variant="secondary" disabled={busy||refreshing} onClick={refresh}>Refresh</Button>}/>
 {error?<AlertBanner variant="error">{error}</AlertBanner>:null}{limited?<AlertBanner variant="warning">Record limit reached. Totals and writes are disabled until complete history is available.</AlertBanner>:null}{success?<AlertBanner variant="success">{success}</AlertBanner>:null}
 <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-800">{cards.map(([label,value])=><div key={label} className="bg-white p-4 dark:bg-slate-900"><p className="text-xs text-slate-500 dark:text-slate-400">{label}</p><p className="mt-2 text-xl font-semibold tabular-nums">{error||limited?'—':value}</p></div>)}</div>
 <p className="text-xs text-slate-500">Reminders use the recorded fleet odometer or agency-local date. Schedules do not block bookings or change vehicle status; use <Link href="/vehicles" className="text-indigo-600 underline">Fleet</Link> to manage availability. Linked expenses are already included in Payments.</p>
 <div className="grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
 <Surface className="p-4"><h2 className="text-sm font-semibold">Service record</h2><form onSubmit={submit} className="mt-3 space-y-3">{message?<AlertBanner variant="error">{message}</AlertBanner>:null}
 <fieldset disabled={blocked||uncertain} className="space-y-3">
 <label className="block text-xs font-medium">Action<select className={FIELD} value={kind} onChange={e=>{setKind(e.target.value as Kind);reset();}}><option value="schedule">Schedule service</option><option value="complete">Complete service</option><option value="cancel">Cancel schedule</option></select></label>
 {kind==='schedule'?<><label className="block text-xs font-medium">Vehicle<select required className={FIELD} value={vehicle} onChange={e=>setVehicle(e.target.value)}><option value="">Select vehicle</option>{vehicles.filter(v=>v.status!=='retired').map(v=><option key={v.id} value={v.id}>{label(v.id)}</option>)}</select></label>
 <label className="block text-xs font-medium">Service title<input required minLength={3} maxLength={100} className={FIELD} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Oil change, tyres, repair…"/></label>
 <label className="block text-xs font-medium">Due date<input type="date" className={FIELD} value={date} onChange={e=>setDate(e.target.value)}/></label>
 <label className="block text-xs font-medium">Due odometer (km)<input type="number" min="0" max="3000000" step="1" className={FIELD} value={dueKm} onChange={e=>setDueKm(e.target.value)}/></label>
 </>:<label className="block text-xs font-medium">Open schedule<select required className={FIELD} value={schedule} onChange={e=>{setSchedule(e.target.value);setObserved('');setExpense('');setProvider('');setNotes('');}}><option value="">Select schedule</option>{available.map(j=><option key={j.schedule.id} value={j.schedule.id}>{label(j.schedule.vehicle_id)} · {j.schedule.title}</option>)}</select></label>}
 {kind==='complete'?<><label className="block text-xs font-medium">Observed odometer (km)<input type="number" required min="0" max="3000000" step="1" value={observed} onChange={e=>setObserved(e.target.value)} className={FIELD}/></label>
 <label className="block text-xs font-medium">Link existing expense (optional)<select className={FIELD} value={expense} onChange={e=>setExpense(e.target.value)}><option value="">No expense linked</option>{expenses.filter(e=>!used.has(e.id)).map(e=><option key={e.id} value={e.id}>{e.memo} · {money(e.amount_minor)}</option>)}</select></label><Link href="/payments" className="block text-xs text-indigo-600 underline dark:text-indigo-300">Record an expense in Payments first</Link></>:null}
 <label className="block text-xs font-medium">Service provider (optional)<input maxLength={120} className={FIELD} value={provider} onChange={e=>setProvider(e.target.value)}/></label>
 <label className="block text-xs font-medium">{kind==='cancel'?'Cancellation reason':'Notes'}<textarea required={kind==='cancel'} maxLength={500} className={FIELD} value={notes} onChange={e=>setNotes(e.target.value)}/></label>
 </fieldset><Button type="submit" className="w-full" disabled={blocked}>{busy?'Saving…':uncertain?'Retry same record':'Save record'}</Button><p className="text-xs text-slate-500">Saved records are permanent; complete or cancel an open schedule to resolve it.</p></form></Surface>
 <Surface className="min-w-0 overflow-hidden"><div className="space-y-3 border-b border-slate-200 p-4 dark:border-slate-800"><h2 className="text-sm font-semibold">Service schedules & history</h2><div className="flex flex-wrap gap-2"><input aria-label="Search services" placeholder="Service or vehicle" className={FIELD+' flex-1'} value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/><select aria-label="Filter service status" className={FIELD+' sm:w-auto'} value={filter} onChange={e=>{setFilter(e.target.value);setPage(1);}}>{['all','scheduled','due','overdue','completed','cancelled'].map(s=><option key={s} value={s}>{s}</option>)}</select></div></div>
 <div className="divide-y divide-slate-100 dark:divide-slate-800">{rows.map(j=>{const s=j.schedule,r=j.resolution,cost=r?.expense_id?byExpense.get(r.expense_id):null;return <article className="space-y-2 p-4 text-xs" key={s.id}><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">{s.title}</h3><span className="rounded-md border px-2 py-1 capitalize">{status(j)}</span></div><p>{label(s.vehicle_id)}</p><p className="text-slate-500">Due: {s.due_date??'No date'} · {s.due_odometer_km!==null?s.due_odometer_km+' km':'No mileage target'}</p>{s.provider?<p>Provider: {s.provider}</p>:null}{s.notes?<p className="break-words">{s.notes}</p>:null}{r?<div className="rounded-md bg-slate-50 p-3 dark:bg-slate-950"><p>{r.kind==='complete'?'Completed':'Cancelled'} · {r.created_at.slice(0,10)}{r.observed_odometer_km!==null?' · '+r.observed_odometer_km+' km':''}</p>{r.provider?<p>Provider: {r.provider}</p>:null}{r.notes?<p className="break-words">{r.notes}</p>:null}{r.expense_id?<p>Linked expense: {cost?money(cost.amount_minor):'Unavailable'}</p>:null}</div>:<div className="flex gap-2"><Button size="sm" variant="secondary" disabled={blocked||uncertain} onClick={()=>{reset();setKind('complete');setSchedule(s.id);}}>Complete</Button><Button size="sm" variant="ghost" disabled={blocked||uncertain} onClick={()=>{reset();setKind('cancel');setSchedule(s.id);}}>Cancel</Button></div>}</article>;})}</div>
 {!rows.length?<p className="p-6 text-center text-sm text-slate-500">{error?'Maintenance history unavailable.':'No matching service records.'}</p>:null}
 <nav aria-label="Service pagination" className="flex items-center justify-between gap-2 border-t p-3 text-xs dark:border-slate-800"><span>{visible.length} loaded matches · {current}/{pages}</span><div className="flex gap-2"><Button size="sm" disabled={current<=1} onClick={()=>setPage(current-1)}>Previous</Button><Button size="sm" disabled={current>=pages} onClick={()=>setPage(current+1)}>Next</Button></div></nav></Surface>
 </div></section>;
}
