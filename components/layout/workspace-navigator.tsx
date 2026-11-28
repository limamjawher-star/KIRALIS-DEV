'use client';
import {useEffect,useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
import {Search,ArrowRight,X} from 'lucide-react';
import {useAppPreferences} from '@/components/providers/app-preferences-provider';
import {NAV_ITEMS} from '@/lib/navigation';
import {searchWorkspace} from '@/lib/navigation-search';
import {NavIcon} from '@/components/ui/nav-icon';
export function WorkspaceNavigator(){
 const {dict}=useAppPreferences(),router=useRouter();
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),input=useRef<HTMLInputElement>(null);
 const [query,setQuery]=useState('');
 const labels=Object.fromEntries(NAV_ITEMS.map(item=>[item.key,dict.modules[item.key].navLabel]));
 const results=searchWorkspace(query,labels);
 function open(){if(dialog.current?.open)return;setQuery('');dialog.current?.showModal();input.current?.focus();}
 function close(){dialog.current?.close();}
 useEffect(()=>{const onKey=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(dialog.current?.open)dialog.current.close();else{setQuery('');dialog.current?.showModal();input.current?.focus();}}};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);},[]);
 function go(href:string){close();router.push(href);}
 return <><button ref={trigger} type="button" onClick={open} aria-label="Find a workspace page" aria-haspopup="dialog" className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-[var(--kiralis-border)] bg-[var(--kiralis-surface)] px-2.5 text-slate-600 hover:text-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-300"><Search className="h-4 w-4" aria-hidden="true"/><span className="hidden text-xs xl:inline">Find a page</span><kbd className="hidden rounded border px-1 text-[10px] xl:inline">Ctrl K</kbd></button>
 <dialog ref={dialog} onClose={()=>trigger.current?.focus()} aria-labelledby="workspace-nav-title" className="kiralis-command fixed inset-x-0 top-[12dvh] mx-auto max-h-[76dvh] w-[calc(100%-24px)] max-w-lg overflow-auto rounded-2xl border border-[var(--kiralis-border)] bg-[var(--kiralis-surface)] p-0 text-slate-950 shadow-2xl dark:text-white">
  <div className="border-b border-[var(--kiralis-border)] p-4"><div className="flex items-center justify-between gap-2"><h2 id="workspace-nav-title" className="font-display font-semibold">Go to a page</h2><button type="button" aria-label="Close page finder" onClick={close} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950"><X className="h-4 w-4"/></button></div><label className="sr-only" htmlFor="workspace-nav-query">Search workspace pages</label><input ref={input} id="workspace-nav-query" type="search" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&results[0]){e.preventDefault();go(results[0].href);}}} placeholder="Fleet, booking, finance…" className="mt-3 min-h-11 w-full rounded-lg border border-[var(--kiralis-border)] bg-transparent px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"/></div>
  <div className="p-2">{results.length?results.map(item=><button key={item.key} type="button" onClick={()=>go(item.href)} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm hover:bg-indigo-50 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-indigo-950"><NavIcon name={item.icon} className="h-4 w-4 text-indigo-600 dark:text-indigo-300"/><span className="flex-1">{labels[item.key]}</span><span className="text-xs text-slate-500">{dict.navGroups[item.group]}</span><ArrowRight className="h-3.5 w-3.5 text-slate-400"/></button>):<p role="status" className="p-4 text-sm text-slate-500">No matching pages.</p>}</div>
  <p className="border-t border-[var(--kiralis-border)] px-4 py-3 text-xs text-slate-500">Search navigation only, not customer or agency records. Enter opens first result · Esc closes.</p>
 </dialog></>;
}
