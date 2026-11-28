
'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {Sparkles,ShieldCheck,SendHorizontal} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Surface} from '@/components/ui/surface';
import {PageHeader} from '@/components/ui/page-header';
import {AlertBanner} from '@/components/ui/alert-banner';
import {allowedTopic,TOPICS,SUGGESTIONS,type Topic,type Answer} from '@/lib/assistant/domain';
type Turn={question:string;answer:Answer;guidance:string|null;requestedAi:boolean};
export function AssistantView({agencyId,role,aiEnabled}:{agencyId:string;role:string;aiEnabled:boolean}){
 const [question,setQuestion]=useState(''),[ai,setAi]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[history,setHistory]=useState<Turn[]>([]);
 const request=useRef<AbortController|null>(null);
 useEffect(()=>()=>{request.current?.abort();request.current=null;},[]);
 async function ask(raw:string,topic?:Topic){
 const q=raw.trim();if(!q||q.length>300||request.current)return;
 const controller=new AbortController();request.current=controller;setBusy(true);setError('');
 const requestedAi=ai&&aiEnabled;setAi(false);
 try{
 const response=await fetch('/api/assistant',{method:'POST',headers:{'Content-Type':'application/json','x-expected-agency-id':agencyId},body:JSON.stringify({question:q,...(topic?{topic}:{}),ai:requestedAi}),cache:'no-store',signal:controller.signal});
 const data=await response.json().catch(()=>null) as {ok?:boolean;agencyId?:string;answer?:Answer;guidance?:string|null;error?:string}|null;
 if(controller.signal.aborted||request.current!==controller)return;
 if(!response.ok||!data?.ok||data.agencyId!==agencyId||!data.answer){setError(data?.error??'Could not load an answer. Try again.');return;}
 const result=data.answer;setHistory(old=>[...old.slice(-7),{question:q,answer:result,guidance:data.guidance??null,requestedAi}]);setQuestion('');
 }catch{if(!controller.signal.aborted)setError('Connection interrupted. Try again.');}finally{if(request.current===controller){request.current=null;setBusy(false);}}
 }
 function clear(){request.current?.abort();request.current=null;setBusy(false);setHistory([]);setError('');setQuestion('');setAi(false);}
 return <div className="space-y-4">
 <PageHeader title="KIRALIS Assistant" description="Ask about your agency operations. Answers use recorded data, not estimated figures." action={<Button variant="secondary" onClick={clear}>Clear conversation</Button>}/>
 <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
 <Surface className="min-w-0 overflow-hidden"><div className="flex items-center gap-3 border-b border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950"><Sparkles className="h-5 w-5 text-indigo-600 dark:text-indigo-300" aria-hidden="true"/><div><h2 className="font-display text-base font-semibold">Operations assistant</h2><p className="text-xs text-slate-500">Read-only · rule-based data answers</p></div></div>
 <div className="min-h-48 space-y-5 p-4" aria-live="polite" aria-busy={busy}>
 {!history.length?<div className="py-8 text-center"><p className="font-semibold">What would you like to check?</p><p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">Choose a suggested question or type a supported business question below. This is not unrestricted AI chat.</p></div>:null}
 {history.map((turn,i)=><article key={i} className="space-y-3"><p className="ml-auto w-fit max-w-full break-words rounded-lg bg-indigo-50 px-3 py-2 text-sm dark:bg-indigo-950">{turn.question}</p><div className="space-y-3 rounded-xl border border-slate-200 p-5 dark:border-slate-800"><div><h3 className="text-sm font-semibold">{turn.answer.title}</h3><p className="text-xs text-slate-500">Agency date: {turn.answer.asOf}</p></div>{turn.answer.ready?<dl className="grid grid-cols-2 gap-2">{turn.answer.facts.map(f=><div key={f.label} className="min-w-0 rounded-md bg-slate-50 p-3 dark:bg-slate-950"><dt className="text-xs text-slate-500">{f.label}</dt><dd className="mt-1 break-words text-lg font-semibold tabular-nums">{f.value}</dd></div>)}</dl>:null}<p className="text-xs text-slate-600 dark:text-slate-300">{turn.answer.note}</p><p className="text-sm">{turn.answer.action}</p><Link href={turn.answer.href} className="text-sm font-medium text-indigo-700 underline dark:text-indigo-300">Open source workspace</Link>{turn.guidance?<div className="rounded-md border border-slate-200 p-3 dark:border-slate-700"><h4 className="text-xs font-semibold">Optional AI guidance · verify independently</h4><p className="mt-2 whitespace-pre-wrap break-words text-sm">{turn.guidance}</p></div>:turn.requestedAi?<p className="text-xs text-slate-500">AI guidance unavailable for this request. Recorded facts above remain independent.</p>:null}</div></article>)}
 {busy?<p role="status" className="text-sm text-slate-500">Checking agency records…</p>:null}{error?<AlertBanner variant="error">{error}</AlertBanner>:null}
 </div><form onSubmit={e=>{e.preventDefault();void ask(question);}} className="space-y-3 border-t border-slate-200 p-4 dark:border-slate-800"><label htmlFor="assistant-question" className="sr-only">Business question</label><div className="flex gap-2"><input id="assistant-question" value={question} onChange={e=>setQuestion(e.target.value)} maxLength={300} disabled={busy} placeholder="Ask about your agency…" className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900"/><Button type="submit" disabled={busy||!question.trim()}><SendHorizontal className="h-4 w-4" aria-hidden="true"/>Ask</Button></div>
 {aiEnabled?<label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300"><input type="checkbox" checked={ai} disabled={busy} onChange={e=>setAi(e.target.checked)} className="mt-0.5 accent-indigo-600"/>Include optional Gemini guidance for this request. Only operational aggregate counts are sent to Google; provider terms, quotas and costs may apply. Financial data is never sent.</label>:null}<p className="text-xs text-slate-500">Do not enter customer details or confidential notes. Conversation history is held only in this open workspace.</p></form></Surface>
 <Surface className="min-w-0 self-start p-5"><h2 className="font-display text-base font-semibold">Suggested questions</h2><div className="mt-3 space-y-2">{TOPICS.filter(t=>allowedTopic(t,role)).map(t=><button type="button" key={t} disabled={busy} onClick={()=>void ask(SUGGESTIONS[t],t)} className="min-h-11 w-full rounded-lg border border-slate-200 px-3 py-2 text-left text-sm hover:border-indigo-500 disabled:opacity-50 dark:border-slate-700">{SUGGESTIONS[t]}</button>)}</div><div className="mt-4 flex gap-2 border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-slate-800"><ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true"/><p>No record changes, customer lookup, pricing changes or payment transfers. Answers respect your agency role.</p></div></Surface>
 </div></div>;
}
