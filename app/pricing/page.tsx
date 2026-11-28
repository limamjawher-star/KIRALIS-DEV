import type {Metadata} from 'next';
import Link from 'next/link';
import {KiralisLogo} from '@/components/brand/kiralis-logo';
import {SubscriptionOffer} from '@/components/commercial/subscription-offer';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Pricing — KIRALIS',description:'One agency workspace. Monthly or annual subscriptions, with the first month free.'};
export default function PricingPage(){
 return <main className="min-h-screen bg-[var(--kiralis-canvas)] text-slate-950 dark:text-white">
  <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
   <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-6"><Link href="/welcome" aria-label="KIRALIS home"><KiralisLogo size="lg"/></Link><Link href="/login" className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-900">Sign in</Link></div>
  </header>
  <div className="mx-auto max-w-5xl space-y-8 px-4 pb-12 pt-10 sm:px-6 sm:pt-16">
   <div className="max-w-3xl"><p className="text-xs font-semibold uppercase tracking-[.14em] text-indigo-700 dark:text-indigo-300">For car rental agencies</p><h1 className="mt-3 font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Straightforward pricing.<br/>More time for your agency.</h1><p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">Run your fleet, bookings, staff and daily operations in one private workspace. Choose the billing term that works for your agency.</p></div>
   <SubscriptionOffer publicPage/>
   <p className="text-xs text-slate-500 dark:text-slate-400">Prices per agency in Tunisian dinars. Any applicable taxes and invoicing details will be confirmed before paid activation.</p>
  </div>
 </main>;
}
