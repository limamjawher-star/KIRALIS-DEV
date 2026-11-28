import { NextResponse,type NextRequest } from 'next/server';
import { isTrustedOriginRequest } from '@/lib/agency/server';
import { isValidUuid } from '@/lib/agency/types';
import { NO_STORE_CACHE_HEADERS } from '@/lib/auth/validation';
import { resolveAuthenticatedAgencyForApi } from '@/lib/vehicles/server';
import { isTeamSchemaMissing } from '@/lib/team/domain';

export const dynamic='force-dynamic';

export async function DELETE(request:NextRequest,{params}:{
  params:Promise<{id:string}>
}){
  if(!request.headers.get('origin')||!isTrustedOriginRequest(request))
    return NextResponse.json({ok:false,error:'Untrusted request origin.'},
      {status:403,headers:NO_STORE_CACHE_HEADERS});
  const ctx=await resolveAuthenticatedAgencyForApi();
  if(!ctx.ok)return NextResponse.json({ok:false,error:ctx.error},
    {status:ctx.status,headers:NO_STORE_CACHE_HEADERS});
 if(request.headers.get('x-expected-agency-id')!==ctx.activeAgency.id)return NextResponse.json({ok:false,error:'The active agency changed. Reload before saving.'},{status:409,headers:NO_STORE_CACHE_HEADERS});
  if(ctx.activeMembership.role!=='owner')
    return NextResponse.json({ok:false,error:'Only the Owner may revoke invitations.'},
      {status:403,headers:NO_STORE_CACHE_HEADERS});
  const {id}=await params;
  if(!isValidUuid(id))return NextResponse.json({ok:false,error:'Invalid invitation ID.'},
    {status:400,headers:NO_STORE_CACHE_HEADERS});
  const {data,error}=await ctx.supabase.rpc('revoke_agency_invitation',{
    p_agency_id:ctx.activeAgency.id,
    p_invitation_id:id,
  });
  if(error){
    const missing=isTeamSchemaMissing(error);
    const status=error.code==='P0002'?404:error.code==='23514'?409:
      error.code==='42501'?403:missing?503:500;
    return NextResponse.json({ok:false,error:
      status===404?'Invitation not found.':
      status===409?'Invitation is no longer pending.':
      status===403?'Permission denied.':
      missing?'Staff invitations are not enabled.':
      'Unable to revoke invitation.'},
    {status,headers:NO_STORE_CACHE_HEADERS});
  }
  return NextResponse.json({ok:true,agencyId:ctx.activeAgency.id,invitation:data},
    {headers:NO_STORE_CACHE_HEADERS});
}
