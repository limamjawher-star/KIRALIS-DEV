'use client';
import Link from 'next/link';
import {Button} from '@/components/ui/button';
export default function WorkspaceError({reset}:{error:Error & {digest?:string};reset:()=>void}){
 return <section role="alert" className="mx-auto max-w-lg space-y-3 rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
  <h1 className="text-lg font-semibold">Unable to load this workspace</h1>
  <p className="text-sm text-slate-600 dark:text-slate-300">Try loading the page again. If the problem continues, return to the dashboard.</p>
  <div className="flex flex-wrap items-center gap-3"><Button variant="primary" onClick={reset}>Try again</Button><Link href="/" className="text-sm font-medium text-indigo-700 underline dark:text-indigo-300">Dashboard</Link></div>
 </section>;
}
