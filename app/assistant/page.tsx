
import {requireActiveAgencyContext} from '@/lib/agency/server';
import {AssistantView} from '@/components/modules/assistant-view';
import {geminiEnabled} from '@/lib/assistant/gemini';
export const dynamic='force-dynamic';
export const metadata={title:'Assistant — KIRALIS'};
export default async function AssistantPage(){
 const {activeAgency,activeMembership}=await requireActiveAgencyContext();
 return <AssistantView key={activeAgency.id+':'+activeMembership.role} agencyId={activeAgency.id} role={activeMembership.role} aiEnabled={activeMembership.role==='owner'&&geminiEnabled()}/>;
}
