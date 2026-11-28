import { NextResponse, type NextRequest } from 'next/server';
import { isTrustedOriginRequest } from '@/lib/agency/server';
import { validateAgencyProfile } from '@/lib/agency/settings';
import { NO_STORE_CACHE_HEADERS } from '@/lib/auth/validation';
import { resolveAuthenticatedAgencyForApi } from '@/lib/vehicles/server';

export const dynamic='force-dynamic';

/** Owner-only agency identity editing. No financial, tax, locale or RBAC changes. */
export async function PATCH(request:NextRequest) {
  if(!request.headers.get('origin')||!isTrustedOriginRequest(request))return NextResponse.json(
    {ok:false,error:'Untrusted origin.'},
    {status:403,headers:NO_STORE_CACHE_HEADERS}
  );
  const ctx=await resolveAuthenticatedAgencyForApi();
  if(!ctx.ok)return NextResponse.json({ok:false,error:ctx.error},
    {status:ctx.status,headers:NO_STORE_CACHE_HEADERS});
 if(request.headers.get('x-expected-agency-id')!==ctx.activeAgency.id)return NextResponse.json({ok:false,error:'The active agency changed. Reload before saving.'},{status:409,headers:NO_STORE_CACHE_HEADERS});
  if(ctx.activeMembership.role!=='owner')return NextResponse.json(
    {ok:false,error:'Only the agency owner can edit business details.'},
    {status:403,headers:NO_STORE_CACHE_HEADERS}
  );
  if(Number(request.headers.get('content-length')||0)>4096)return NextResponse.json(
    {ok:false,error:'Request too large.'},{status:413,headers:NO_STORE_CACHE_HEADERS}
  );
  let raw:unknown;
  try {
    const body=await request.text();
    if(body.length>4096)return NextResponse.json(
      {ok:false,error:'Request too large.'},{status:413,headers:NO_STORE_CACHE_HEADERS});
    raw=JSON.parse(body);
  }catch{
    return NextResponse.json({ok:false,error:'Invalid JSON.'},
      {status:400,headers:NO_STORE_CACHE_HEADERS});
  }
  const version=request.headers.get('x-profile-version');
  if(!version||version.length>64||!Number.isFinite(Date.parse(version)))return NextResponse.json({ok:false,error:'Reload agency settings before saving.'},{status:409,headers:NO_STORE_CACHE_HEADERS});
  const checked=validateAgencyProfile(raw);
  if(!checked.ok)return NextResponse.json({ok:false,error:checked.error},
    {status:400,headers:NO_STORE_CACHE_HEADERS});

  const {data,error}=await ctx.supabase.from('agencies').update({
    name:checked.data.name,
    legal_name:checked.data.legalName,
    email:checked.data.email,
    phone:checked.data.phone,
    city:checked.data.city,
    address:checked.data.address,
  }).eq('id',ctx.activeAgency.id).eq('updated_at',version).select(
    'id,name,legal_name,email,phone,city,address,updated_at'
  ).maybeSingle();
  if(!error&&!data)return NextResponse.json({ok:false,error:'Agency details changed elsewhere. Reload before saving again.'},{status:409,headers:NO_STORE_CACHE_HEADERS});
  if(error||!data)return NextResponse.json({
    ok:false,error:'Could not save agency details. Check your access and try again.',
  },{status:error?.code==='42501'?403:503,headers:NO_STORE_CACHE_HEADERS});
  return NextResponse.json({ok:true,agency:data,agencyId:ctx.activeAgency.id},
    {headers:NO_STORE_CACHE_HEADERS});
}
