import {redirect} from 'next/navigation';
import {requireActiveAgencyContext} from '@/lib/agency/server';
import {listSupport} from '@/lib/saas/customer-tools-server';
import {PageHeader} from '@/components/ui/page-header';
import {SupportForm} from '@/components/commercial/customer-tools';
import {SupportList} from '@/components/commercial/support-list';
export const dynamic='force-dynamic';
export default async function SupportPage({searchParams}:{searchParams:Promise<{page?:string}>}){
 const {activeAgency,activeMembership}=await requireActiveAgencyContext();if(activeMembership.role!=='owner')redirect('/settings');
 const raw=Number((await searchParams).page??1),page=Number.isSafeInteger(raw)&&raw>=1&&raw<=40001?raw:1;
 const data=await listSupport(activeAgency.id,(page-1)*25);
 return <div className="space-y-5" key={activeAgency.id}><PageHeader title="Support center" description="Submit requests and review the KIRALIS team's recorded responses."/><div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]"><SupportForm agencyId={activeAgency.id}/><SupportList data={data} page={page}/></div></div>;
}
