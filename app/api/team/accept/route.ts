import { NextResponse,type NextRequest } from 'next/server';
import { isTrustedOriginRequest } from '@/lib/agency/server';
import { NO_STORE_CACHE_HEADERS } from '@/lib/auth/validation';
import { createSupabaseServerClient,getAuthenticatedUser } from '@/lib/supabase/server';
import { isTeamSchemaMissing } from '@/lib/team/domain';
import { hashInvitationToken } from '@/lib/team/tokens';

export const dynamic='force-dynamic';

export async function POST(request:NextRequest){
  if(!request.headers.get('origin')||!isTrustedOriginRequest(request))
    return NextResponse.json({ok:false,error:'Untrusted origin.'},
      {status:403,headers:NO_STORE_CACHE_HEADERS});
  const auth=await getAuthenticatedUser();
  if(!auth.configured)return NextResponse.json({ok:false,error:'Sign-in unavailable.'},
    {status:503,headers:NO_STORE_CACHE_HEADERS});
  if(!auth.user)return NextResponse.json({ok:false,error:'Sign in to accept this invitation.'},
    {status:401,headers:NO_STORE_CACHE_HEADERS});
  if(Number(request.headers.get('content-length')||0)>1024)
    return NextResponse.json({ok:false,error:'Request too large.'},
      {status:413,headers:NO_STORE_CACHE_HEADERS});
  let raw:unknown;
  try {
    const text=await request.text();
    if(text.length>1024)return NextResponse.json({ok:false,error:'Request too large.'},
      {status:413,headers:NO_STORE_CACHE_HEADERS});
    raw=JSON.parse(text);
  }catch{
    return NextResponse.json({ok:false,error:'Invalid request.'},
      {status:400,headers:NO_STORE_CACHE_HEADERS});
  }
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||
    Object.keys(raw).length!==1||!('token' in raw))
    return NextResponse.json({ok:false,error:'Invalid invitation link.'},
      {status:400,headers:NO_STORE_CACHE_HEADERS});
  const hash=hashInvitationToken(raw.token);
  if(!hash)return NextResponse.json({ok:false,error:'Invalid invitation link.'},
    {status:400,headers:NO_STORE_CACHE_HEADERS});
  const supabase=await createSupabaseServerClient();
  const {data,error}=await supabase.rpc('accept_agency_invitation',{
    p_token_hash:hash,
  });
  if(error||!Array.isArray(data)||data.length!==1){
    const missing=isTeamSchemaMissing(error);
    const status=missing?503:error?.code==='23505'?409:error?.code==='42501'?403:500;
    return NextResponse.json({ok:false,error:
      missing?'Staff invitations are temporarily unavailable.':
      status===409?'You already belong to this agency.':
      'Invitation invalid, expired or intended for a different verified email.'},
    {status,headers:NO_STORE_CACHE_HEADERS});
  }
  // No accepted token is ever returned to the client; DB transition is single-use.
  return NextResponse.json({
    ok:true,agencyId:data[0].agency_id,role:data[0].role,
  },{headers:NO_STORE_CACHE_HEADERS});
}
