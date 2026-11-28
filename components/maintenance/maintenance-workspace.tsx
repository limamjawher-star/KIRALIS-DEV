
'use client';
import React,{useMemo,useRef,useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {Button} from '@/components/ui/button';
import {Surface} from '@/components/ui/surface';
import {StatStrip} from '@/components/ui/stat-strip';
import {PageHeader} from '@/components/ui/page-header';
import {AlertBanner} from '@/components/ui/alert-banner';
import {formatTndFromMillimes as money} from '@/lib/currency';
import {validateMaintenance,sameMaintenance,dueState,type Draft,type MaintenanceEvent,type Kind} from '@/lib/maintenance/domain';
import {maintenanceHref,type MaintenancePageData,type MaintenanceQuery} from '@/lib/maintenance/pagination';
const FIELD='min-h-11 min-w-0 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900';
export function MaintenanceWorkspace({agencyId,today,data,query}:{agencyId:string;today:string;data:MaintenancePageData;query:MaintenanceQuery}){
 const {vehicles,expenses,jobs,costs,stats,count,page,vehicleOptions}=data;
 const router=useRouter();const [refreshing,startTransition]=useTransition();
 const [kind,setKind]=useState<Kind>('schedule'),[vehicle,setVehicle]=useState(''),[schedule,setSchedule]=useState(''),[title,setTitle]=useState(''),[date,setDate]=useState(''),[dueKm,setDueKm]=useState(''),[observed,setObserved]=useState(''),[provider,setProvider]=useState(''),[notes,setNotes]=useState(''),[expense,setExpense]=useState('');
 const [busy,setBusy]=useState(false),[uncertain,setUncertain]=useState(false),[message,setMessage]=useState(''),[success,setSuccess]=useState(''),[filter,setFilter]=useState(query.status),[search,setSearch]=useState(query.search),[optionSearch,setOptionSearch]=useState(query.optionSearch);
 const pending=useRef<Draft|null>(null),lock=useRef(false);
 const byVehicle=useMemo(()=>new Map(vehicles.map(v=>[v.id,v])),[vehicles]);
 const byExpense=useMemo(()=>new Map(costs.map(e=>[e.id,e])),[costs]);
 const available=Array.from(new Map([...data.open.map(schedule=>({schedule,resolution:null})),...jobs.filter(j=>!j.resolution)].map(j=>[j.schedule.id,j])).values());
 const status=(j:typeof jobs[number])=>dueState(j,today,byVehicle.get(j.schedule.vehicle_id)?.odometer_km??null);
 const label=(id:string)=>{const v=byVehicle.get(id);return v? v.brand+' '+v.model+' · '+v.plate_number:id.slice(0,8);};
 const pages=Math.max(1,Math.ceil(count/25)),current=page,rows=jobs;
 function navigate(next:MaintenanceQuery){if(lock.current||uncertain||refreshing)return;startTransition(()=>router.push(maintenanceHref(next)));}
 const selected=available.find(j=>j.schedule.id===schedule);
 const blocked=busy||refreshing;
 function refresh(){startTransition(()=>router.refresh());}
 function reset(){setVehicle('');setSchedule('');setTitle('');setDate('');setDueKm('');setObserved('');setProvider('');setNotes('');setExpense('');}
 async function submit(e:React.FormEvent){
 e.preventDefault();if(lock.current||refreshing)return;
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
 const cards=[['Open schedules',String(stats.open)],['Due / overdue',String(stats.due)],['Vehicles in maintenance',String(stats.maintenance)],['Linked expenses',money(stats.linked)]];
 return <section className="space-y-4">
 <PageHeader title="Maintenance" description="Schedule services, record repairs and track linked expenses." action={<Button variant="secondary" disabled={busy||refreshing} onClick={refresh}>Refresh</Button>}/>
{success?<AlertBanner variant="success">{success}</AlertBanner>:null}
 <StatStrip items={cards.map(([label,value])=>({id:label,label,value,note:'Complete recorded history'}))}/>
 <p className="text-xs text-slate-500">Reminders use the recorded fleet odometer or agency-local date. Schedules do not block bookings or change vehicle status; use <Link href="/vehicles" className="text-indigo-600 underline">Fleet</Link> to manage availability. Linked expenses are already included in Payments.</p>
 <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
 <Surface className="min-w-0 p-5"><h2 className="font-display text-base font-semibold">Service record</h2><form onSubmit={submit} className="mt-3 space-y-3">{message?<AlertBanner variant="error">{message}</AlertBanner>:null}
 <fieldset disabled={blocked||uncertain} className="space-y-3"><div className="space-y-1.5"><label className="block text-xs font-semibold" htmlFor="maintenance-option-search">Find older vehicles, schedules or expenses</label><div className="flex gap-2"><input id="maintenance-option-search" maxLength={120} className={FIELD} value={optionSearch} onChange={e=>setOptionSearch(e.target.value)} placeholder="Search options"/><Button type="button" size="sm" variant="secondary" onClick={()=>navigate({...query,optionSearch:optionSearch.trim()})}>Find</Button></div><p className="text-xs text-slate-500">Search before completing the form; up to 100 matches per selector.</p></div>
 <label className="block space-y-1.5 text-xs font-semibold">Action<select className={FIELD} value={kind} onChange={e=>{setKind(e.target.value as Kind);reset();}}><option value="schedule">Schedule service</option><option value="complete">Complete service</option><option value="cancel">Cancel schedule</option></select></label>
 {kind==='schedule'?<><label className="block space-y-1.5 text-xs font-semibold">Vehicle<select required className={FIELD} value={vehicle} onChange={e=>setVehicle(e.target.value)}><option value="">Select vehicle</option>{vehicles.filter(v=>vehicleOptions.includes(v.id)&&v.status!=='retired').map(v=><option key={v.id} value={v.id}>{label(v.id)}</option>)}</select></label>
 <label className="block space-y-1.5 text-xs font-semibold">Service title<input required minLength={3} maxLength={100} className={FIELD} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Oil change, tyres, repair…"/></label>
 <label className="block space-y-1.5 text-xs font-semibold">Due date<input type="date" className={FIELD} value={date} onChange={e=>setDate(e.target.value)}/></label>
 <label className="block space-y-1.5 text-xs font-semibold">Due odometer (km)<input type="number" min="0" max="3000000" step="1" className={FIELD} value={dueKm} onChange={e=>setDueKm(e.target.value)}/></label>
 </>:<label className="block space-y-1.5 text-xs font-semibold">Open schedule<select required className={FIELD} value={schedule} onChange={e=>{setSchedule(e.target.value);setObserved('');setExpense('');setProvider('');setNotes('');}}><option value="">Select schedule</option>{available.map(j=><option key={j.schedule.id} value={j.schedule.id}>{label(j.schedule.vehicle_id)} · {j.schedule.title}</option>)}</select></label>}
 {kind==='complete'?<><label className="block space-y-1.5 text-xs font-semibold">Observed odometer (km)<input type="number" required min="0" max="3000000" step="1" value={observed} onChange={e=>setObserved(e.target.value)} className={FIELD}/></label>
 <label className="block space-y-1.5 text-xs font-semibold">Link existing expense (optional)<select className={FIELD} value={expense} onChange={e=>setExpense(e.target.value)}><option value="">No expense linked</option>{expenses.map(e=><option key={e.id} value={e.id}>{e.memo} · {money(e.amount_minor)}</option>)}</select></label><Link href="/payments" className="block text-xs text-indigo-600 underline dark:text-indigo-300">Record an expense in Payments first</Link></>:null}
 <label className="block space-y-1.5 text-xs font-semibold">Service provider (optional)<input maxLength={120} className={FIELD} value={provider} onChange={e=>setProvider(e.target.value)}/></label>
 <label className="block space-y-1.5 text-xs font-semibold">{kind==='cancel'?'Cancellation reason':'Notes'}<textarea required={kind==='cancel'} maxLength={500} className={FIELD} value={notes} onChange={e=>setNotes(e.target.value)}/></label>
 </fieldset><Button type="submit" variant="primary" className="w-full" disabled={blocked}>{busy?'Saving…':uncertain?'Retry same record':'Save record'}</Button><p className="text-xs text-slate-500">Saved records are permanent; complete or cancel an open schedule to resolve it.</p></form></Surface>
 <Surface className="min-w-0 overflow-hidden"><div className="space-y-3 border-b border-slate-200 p-4 dark:border-slate-800"><h2 className="font-display text-base font-semibold">Service schedules & history</h2><div className="flex flex-wrap gap-2"><input aria-label="Search services" placeholder="Service or vehicle" className={FIELD+' flex-1'} value={search} maxLength={120} disabled={blocked||uncertain} onChange={e=>setSearch(e.target.value)}/><select aria-label="Filter service status" className={FIELD+' sm:w-auto'} value={filter} disabled={blocked||uncertain} onChange={e=>setFilter(e.target.value)}>{['all','scheduled','due','overdue','completed','cancelled'].map(s=><option key={s} value={s}>{s}</option>)}</select><Button type="button" variant="secondary" disabled={blocked||uncertain} onClick={()=>navigate({...query,search:search.trim(),status:filter,page:1})}>Apply filters</Button></div></div>
 <div className="divide-y divide-slate-100 dark:divide-slate-800">{rows.map(j=>{const s=j.schedule,r=j.resolution,cost=r?.expense_id?byExpense.get(r.expense_id):null;return <article className="space-y-3 p-5 text-xs" key={s.id}><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">{s.title}</h3><span className="rounded-md border px-2 py-1 capitalize">{status(j)}</span></div><p>{label(s.vehicle_id)}</p><p className="text-slate-500">Due: {s.due_date??'No date'} · {s.due_odometer_km!==null?s.due_odometer_km+' km':'No mileage target'}</p>{s.provider?<p>Provider: {s.provider}</p>:null}{s.notes?<p className="break-words">{s.notes}</p>:null}{r?<div className="rounded-md bg-slate-50 p-3 dark:bg-slate-950"><p>{r.kind==='complete'?'Completed':'Cancelled'} · {r.created_at.slice(0,10)}{r.observed_odometer_km!==null?' · '+r.observed_odometer_km+' km':''}</p>{r.provider?<p>Provider: {r.provider}</p>:null}{r.notes?<p className="break-words">{r.notes}</p>:null}{r.expense_id?<p>Linked expense: {cost?money(cost.amount_minor):'Unavailable'}</p>:null}</div>:<div className="flex gap-2"><Button size="sm" variant="secondary" disabled={blocked||uncertain} onClick={()=>{reset();setKind('complete');setSchedule(s.id);}}>Complete</Button><Button size="sm" variant="ghost" disabled={blocked||uncertain} onClick={()=>{reset();setKind('cancel');setSchedule(s.id);}}>Cancel</Button></div>}</article>;})}</div>
 {!rows.length?<p className="p-6 text-center text-sm text-slate-500">No matching service records.</p>:null}
 <nav aria-label="Service pagination" className="flex items-center justify-between gap-2 border-t p-3 text-xs dark:border-slate-800"><span>{count} matching services · {current}/{pages}</span><div className="flex gap-2"><Button size="sm" disabled={current<=1||blocked||uncertain} onClick={()=>navigate({...query,page:current-1})}>Previous</Button><Button size="sm" disabled={current>=pages||blocked||uncertain} onClick={()=>navigate({...query,page:current+1})}>Next</Button></div></nav></Surface>
 </div></section>;
}
