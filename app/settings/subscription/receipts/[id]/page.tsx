import type {Metadata} from 'next';
import {notFound,redirect} from 'next/navigation';
import {requireActiveAgencyContext} from '@/lib/agency/server';
import {getOwnerReceipt} from '@/lib/saas/server';
import {SubscriptionConfirmation} from '@/components/commercial/subscription-confirmation';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Subscription confirmation — KIRALIS',robots:{index:false,follow:false}};
export default async function ReceiptPage({params}:{params:Promise<{id:string}>}){
 const {activeAgency,activeMembership}=await requireActiveAgencyContext();
 if(activeMembership.role!=='owner')redirect('/settings');
 const {id}=await params;const receipt=await getOwnerReceipt(activeAgency.id,id);if(!receipt)notFound();
 return <SubscriptionConfirmation receipt={receipt} agencyName={activeAgency.name}/>;
}
