
'use client';
import {useState} from 'react';
import {Button} from '@/components/ui/button';
import {AlertBanner} from '@/components/ui/alert-banner';
import type {AuditEvent} from '@/lib/team/audit';
export function AuditHistory({events,error,limited,timezone}:{events:AuditEvent[];error:string|null;limited:boolean;timezone:string}){
 const [query,setQuery]=useState(''),[page,setPage]=useState(1);
 const rows=events.filter(e=>[e.action,e.entity_type].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 const pages=Math.max(1,Math.ceil(rows.length/25)),current=Math.min(page,pages);
 const fmt=(s:string)=>{try{return new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:timezone}).format(new Date(s));}catch{return s;}};
 return <section className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"><div className="space-y-3 p-4"><h2 className="text-sm font-semibold">Recent audit activity</h2><p className="text-xs text-slate-500">Read-only event history. Sensitive metadata and actor identifiers are not displayed.</p>{error?<AlertBanner variant="error">{error}</AlertBanner>:null}{limited?<AlertBanner variant="warning">Showing up to 100 recent events, not the full history.</AlertBanner>:null}<input aria-label="Search audit events" placeholder="Search action or entity" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"/></div>
 <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="bg-slate-50 dark:bg-slate-950"><tr>{['Time','Action','Entity'].map(h=><th scope="col" className="p-3" key={h}>{h}</th>)}</tr></thead><tbody>{rows.slice((current-1)*25,current*25).map(e=><tr key={e.id} className="border-t border-slate-100 dark:border-slate-800"><td className="whitespace-nowrap p-3">{fmt(e.created_at)}</td><td className="p-3">{e.action}</td><td className="p-3">{e.entity_type}</td></tr>)}</tbody></table></div>
 {!rows.length?<p className="p-4 text-center text-xs text-slate-500">{error?'Audit events unavailable.':'No matching events.'}</p>:null}<nav aria-label="Audit pagination" className="flex items-center justify-between border-t border-slate-200 p-3 text-xs dark:border-slate-800"><span>{rows.length} loaded matches · {current}/{pages}</span><div className="flex gap-2"><Button size="sm" disabled={current<=1} onClick={()=>setPage(current-1)}>Previous</Button><Button size="sm" disabled={current>=pages} onClick={()=>setPage(current+1)}>Next</Button></div></nav></section>;
}
