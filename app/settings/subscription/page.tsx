import type {Metadata} from 'next';
import {redirect} from 'next/navigation';
import {requireActiveAgencyContext} from '@/lib/agency/server';
import {PageHeader} from '@/components/ui/page-header';
import {SubscriptionOffer} from '@/components/commercial/subscription-offer';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Subscription — KIRALIS'};
export default async function SubscriptionPage(){
 const {activeMembership}=await requireActiveAgencyContext();
 if(activeMembership.role!=='owner')redirect('/settings');
 return <div className="mx-auto max-w-4xl space-y-6 pb-8"><PageHeader title="Subscription" description="Review the available KIRALIS subscription terms." meta="Agency settings"/><SubscriptionOffer/><p className="text-xs text-slate-500 dark:text-slate-400">This page shows the offer only. It does not indicate your current subscription, trial expiry or payment status.</p></div>;
}
