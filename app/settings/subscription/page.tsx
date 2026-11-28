import type {Metadata} from 'next';
import {redirect} from 'next/navigation';
import {requireActiveAgencyContext} from '@/lib/agency/server';
import {PageHeader} from '@/components/ui/page-header';
import {SubscriptionOffer} from '@/components/commercial/subscription-offer';
import {getOwnerSubscription,getCommercialAccess} from '@/lib/saas/server';
import {subscriptionStatus,dateLabel} from '@/lib/saas/domain';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Subscription — KIRALIS'};
export default async function SubscriptionPage(){
 const {activeMembership,activeAgency}=await requireActiveAgencyContext();
 if(activeMembership.role!=='owner')redirect('/settings');
 const [row,access]=await Promise.all([getOwnerSubscription(activeAgency.id),getCommercialAccess(activeAgency.id)]);
 return <div className="mx-auto max-w-4xl space-y-6 pb-8"><PageHeader title="Subscription" description="View your trial and recorded subscription terms." meta="Agency settings"/>
 <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><h2 className="font-display text-lg font-semibold">Current subscription</h2>{row?<dl className="mt-4 grid gap-4 sm:grid-cols-2"><div><dt className="text-xs text-slate-500">Status</dt><dd className="mt-1 font-semibold capitalize">{subscriptionStatus(row)} · {row.approval_status??'Unknown approval'}</dd></div><div><dt className="text-xs text-slate-500">Free trial ends</dt><dd className="mt-1 font-semibold">{dateLabel(row.trial_ends_at)}</dd></div><div><dt className="text-xs text-slate-500">Paid term</dt><dd className="mt-1 font-semibold capitalize">{row.paid_plan??'Not recorded'}</dd></div><div><dt className="text-xs text-slate-500">Paid through</dt><dd className="mt-1 font-semibold">{dateLabel(row.paid_ends_at)}</dd></div></dl>:<p role="alert" className="mt-3 text-sm text-slate-500">Subscription information is unavailable. Contact KIRALIS support before making a payment.</p>}<p className="mt-4 text-xs text-slate-500 dark:text-slate-400">Paid terms are confirmed manually. No automatic charges. {access?.read_only?'Workspace changes are currently restricted; authorized records remain readable.':access?.enforcement?'Commercial write enforcement is enabled.':access?'Commercial monitoring mode: workspace writes remain available.':'Commercial access status unavailable.'}</p></section><SubscriptionOffer/></div>;
}
