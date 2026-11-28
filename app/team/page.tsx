import type { Metadata } from 'next';
import { requireActiveAgencyContext } from '@/lib/agency/server';
import { listAgencyTeam } from '@/lib/team/server';
import { TeamWorkspace } from '@/components/modules/team-workspace';

export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Team — KIRALIS'};

export default async function TeamPage(){
  const {activeAgency,activeMembership}=await requireActiveAgencyContext();
  const canManage=activeMembership.role==='owner';
  const team=canManage?await listAgencyTeam(activeAgency.id):{
    members:[],invitations:[],schemaReady:false,limited:false,error:null,
  };
  return <TeamWorkspace key={activeAgency.id+':'+activeMembership.role} agency={activeAgency}
    role={activeMembership.role} now={new Date().toISOString()} initialMembers={team.members}
    initialInvitations={team.invitations} schemaReady={team.schemaReady}
    limited={team.limited} initialError={team.error}/>;
}
