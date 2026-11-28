import { NextResponse,type NextRequest } from 'next/server';
import { isTrustedOriginRequest } from '@/lib/agency/server';
import { NO_STORE_CACHE_HEADERS } from '@/lib/auth/validation';
import { resolveAuthenticatedAgencyForApi } from '@/lib/vehicles/server';
import { listAgencyTeam } from '@/lib/team/server';
import { createInvitationToken,hashInvitationToken } from '@/lib/team/tokens';
import {
 validateInvitationInput,isTeamSchemaMissing,
} from '@/lib/team/domain';

export const dynamic='force-dynamic';

export async function GET(){
  const ctx=await resolveAuthenticatedAgencyForApi();
  if(!ctx.ok)return NextResponse.json({ok:false,error:ctx.error},
    {status:ctx.status,headers:NO_STORE_CACHE_HEADERS});
  if(ctx.activeMembership.role!=='owner')
    return NextResponse.json({ok:false,error:'Only the Owner may manage staff.'},
      {status:403,headers:NO_STORE_CACHE_HEADERS});
  const data=await listAgencyTeam(ctx.activeAgency.id);
  if(data.error)return NextResponse.json({ok:false,error:data.error},
    {status:503,headers:NO_STORE_CACHE_HEADERS});
  return NextResponse.json({ok:true,agencyId:ctx.activeAgency.id,...data},
    {headers:NO_STORE_CACHE_HEADERS});
}

export async function POST(request:NextRequest){
  if(!request.headers.get('origin')||!isTrustedOriginRequest(request))
    return NextResponse.json({ok:false,error:'Untrusted request origin.'},
      {status:403,headers:NO_STORE_CACHE_HEADERS});
  const ctx=await resolveAuthenticatedAgencyForApi();
  if(!ctx.ok)return NextResponse.json({ok:false,error:ctx.error},
    {status:ctx.status,headers:NO_STORE_CACHE_HEADERS});
 if(request.headers.get('x-expected-agency-id')!==ctx.activeAgency.id)return NextResponse.json({ok:false,error:'The active agency changed. Reload before saving.'},{status:409,headers:NO_STORE_CACHE_HEADERS});
  if(ctx.activeMembership.role!=='owner')
    return NextResponse.json({ok:false,error:'Only the Owner may invite staff.'},
      {status:403,headers:NO_STORE_CACHE_HEADERS});
  if(Number(request.headers.get('content-length')||0)>2048)
    return NextResponse.json({ok:false,error:'Request too large.'},
      {status:413,headers:NO_STORE_CACHE_HEADERS});
  let raw:unknown;
  try{
    const body=await request.text();
    if(body.length>2048)return NextResponse.json({ok:false,error:'Request too large.'},
      {status:413,headers:NO_STORE_CACHE_HEADERS});
    raw=JSON.parse(body);
  }catch{return NextResponse.json({ok:false,error:'Invalid JSON.'},
    {status:400,headers:NO_STORE_CACHE_HEADERS});}
  const parsed=validateInvitationInput(raw);
  if(!parsed.ok)return NextResponse.json({ok:false,error:parsed.error},
    {status:400,headers:NO_STORE_CACHE_HEADERS});
  const token=createInvitationToken();
  const hash=hashInvitationToken(token);
  if(!hash)return NextResponse.json({ok:false,error:'Unable to create secure invitation.'},
    {status:500,headers:NO_STORE_CACHE_HEADERS});
  const {data,error}=await ctx.supabase.rpc('create_agency_invitation',{
    p_agency_id:ctx.activeAgency.id,
    p_invited_email:parsed.email,
    p_invited_role:parsed.role,
    p_token_hash:hash,
    p_expires_in_hours:168,
  });
  if(error||!Array.isArray(data)||data.length!==1){
    const conflict=error?.code==='23505';
    const missing=isTeamSchemaMissing(error);
    return NextResponse.json({ok:false,error:
      conflict?'A pending invitation or staff membership already exists for this email.':
      missing?'Staff invitations are not enabled for this workspace.':
      'Unable to create invitation.'},
    {status:conflict?409:missing?503:500,headers:NO_STORE_CACHE_HEADERS});
  }
  // Plaintext bearer token is shown exactly once; the database stores its digest.
  return NextResponse.json({
    ok:true,agencyId:ctx.activeAgency.id,token,
    email:parsed.email,role:parsed.role,expiresInHours:168,
  },{status:201,headers:NO_STORE_CACHE_HEADERS});
}
