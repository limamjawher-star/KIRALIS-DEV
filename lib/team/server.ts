import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
 TEAM_INVITATION_COLUMNS,isTeamSchemaMissing,
 type AgencyTeamMember,type TeamInvitation,type TeamData,
} from './domain';

/** Active Owner only. No token hashes are ever selected. */
export async function listAgencyTeam(agencyId:string):Promise<TeamData>{
  try{
    const supabase=await createSupabaseServerClient();
    const [members,invitations]=await Promise.all([
      supabase.rpc('list_agency_members',{p_agency_id:agencyId}),
      supabase.from('agency_invitations').select(TEAM_INVITATION_COLUMNS,{count:'exact'})
        .eq('agency_id',agencyId).order('created_at',{ascending:false}).order('id').limit(100),
    ]);
    if(isTeamSchemaMissing(members.error)||isTeamSchemaMissing(invitations.error))
      return {members:[],invitations:[],schemaReady:false,limited:false,error:null};
    if(members.error||invitations.error)
      return {members:[],invitations:[],schemaReady:false,limited:false,
        error:'Unable to load staff information.'};
    const rows=(invitations.data??[]) as unknown as TeamInvitation[];
    return {
      members:(members.data??[]) as unknown as AgencyTeamMember[],
      invitations:rows.slice(0,100),schemaReady:true,
      limited:invitations.count===null||invitations.count>rows.length,error:null,
    };
  }catch{
    return {members:[],invitations:[],schemaReady:false,limited:false,
      error:'Unable to load staff information.'};
  }
}
