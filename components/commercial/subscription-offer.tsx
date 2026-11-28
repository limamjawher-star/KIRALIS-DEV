import Link from 'next/link';
import { ArrowRight, Check, Gift, ShieldCheck } from 'lucide-react';
import { KIRALIS_OFFER, annualSavings, annualDiscount, annualMonthlyEquivalent, offerFeatures, trialLabel } from '@/lib/subscription';

export function SubscriptionOffer({publicPage=false}:{publicPage?:boolean}){
 return <div className="space-y-5">
  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 px-5 py-4 dark:border-indigo-900 dark:bg-indigo-950/30">
   <div className="flex min-w-0 items-center gap-3">
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white text-indigo-700 shadow-sm dark:bg-indigo-900 dark:text-indigo-200"><Gift className="h-5 w-5" aria-hidden="true"/></span>
    <div><h2 className="font-semibold text-slate-950 dark:text-white">{trialLabel}</h2><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">For new eligible agencies. Choose a paid term after your free month.</p></div>
   </div>
   <span className="text-sm font-semibold text-indigo-700 dark:text-indigo-200">0 TND to start</span>
  </div>
  <div className="grid gap-4 md:grid-cols-2">
   <article className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7">
    <h3 className="text-base font-semibold">Monthly</h3><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Flexible monthly subscription.</p>
    <p className="mt-6 flex flex-wrap items-baseline gap-2"><span className="font-display text-4xl font-bold tracking-tight tabular-nums">{KIRALIS_OFFER.monthly}</span><span className="text-sm text-slate-500 dark:text-slate-400">TND / month</span></p>
    <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">Pay monthly after the free month.</p>
    <div className="mt-6 border-t border-slate-100 pt-4 text-sm font-medium text-slate-700 dark:border-slate-800 dark:text-slate-300">Same complete workspace</div>
   </article>
   <article className="relative flex min-w-0 flex-col rounded-xl border-2 border-indigo-600 bg-white p-[23px] shadow-sm dark:border-indigo-500 dark:bg-slate-900 sm:p-[27px]">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-base font-semibold">Annual</h3><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">Save {annualDiscount}%</span></div>
    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Best value for established agencies.</p>
    <p className="mt-6 flex flex-wrap items-baseline gap-2"><span className="font-display text-4xl font-bold tracking-tight tabular-nums">{KIRALIS_OFFER.annual}</span><span className="text-sm text-slate-500 dark:text-slate-400">TND / year</span></p>
    <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{annualMonthlyEquivalent} TND/month equivalent, billed yearly after the free month.</p>
    <div className="mt-6 border-t border-slate-100 pt-4 text-sm font-semibold text-indigo-700 dark:border-slate-800 dark:text-indigo-300">Save {annualSavings} TND per paid year</div>
   </article>
  </div>
  <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
   <h2 className="font-display text-lg font-semibold">Included with both terms</h2>
   <ul className="mt-4 grid gap-3 sm:grid-cols-2">{offerFeatures.map(feature=><li key={feature} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"><Check className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true"/>{feature}</li>)}</ul>
   <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
    <p className="flex max-w-xl items-start gap-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400"><ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true"/>No payment details collected in KIRALIS. Trial and subscription activation are arranged manually; there are no automatic charges. Commercial availability is subject to onboarding.</p>
    {publicPage?<Link href="/signup" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-indigo-700 px-5 text-sm font-semibold text-white hover:bg-indigo-800 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:bg-indigo-600">Create agency account <ArrowRight className="h-4 w-4" aria-hidden="true"/></Link>:<Link href="/settings" className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">Back to settings</Link>}
   </div>
  </section>
 </div>;
}
