export default function Loading(){
  return <section role="status" aria-label="Loading workspace" className="space-y-4 py-3">
    <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Loading workspace…</p>
    <div aria-hidden="true" className="space-y-3 animate-pulse motion-reduce:animate-none">
      <div className="h-8 w-40 max-w-full rounded-md bg-slate-200 dark:bg-slate-800"/>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0,1,2,3].map(i=><div key={i} className="h-24 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"/>)}</div>
      <div className="h-40 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"/>
    </div>
  </section>;
}
