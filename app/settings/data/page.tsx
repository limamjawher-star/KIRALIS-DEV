import {redirect} from 'next/navigation';
import {requireActiveAgencyContext} from '@/lib/agency/server';
import {PageHeader} from '@/components/ui/page-header';
import {ExportPanel} from '@/components/commercial/customer-tools';
export const dynamic='force-dynamic';
export default async function DataPage(){const {activeAgency,activeMembership}=await requireActiveAgencyContext();if(activeMembership.role!=='owner')redirect('/settings');return <div className="mx-auto max-w-3xl space-y-5" key={activeAgency.id}><PageHeader title="Data portability" description="Download selected agency records securely."/><ExportPanel agencyId={activeAgency.id}/></div>;}
