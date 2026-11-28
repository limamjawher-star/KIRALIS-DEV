import {readBoundedJson,bodyError} from '@/lib/auth/request-security';

import {NextResponse,type NextRequest} from 'next/server';
import {isTrustedOriginRequest} from '@/lib/agency/server';
import {isValidUuid} from '@/lib/agency/types';
import {NO_STORE_CACHE_HEADERS} from '@/lib/auth/validation';
import {resolveAuthenticatedAgencyForApi} from '@/lib/vehicles/server';
import {validateStaffChange} from '@/lib/team/domain';
export const dynamic='force-dynamic';
const send=(body:object,status=200)=>NextResponse.json(body,{status,headers:NO_STORE_CACHE_HEADERS});
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!request.headers.get('origin')||!isTrustedOriginRequest(request))return send({ok:false,error:'Untrusted origin.'},403);
 const ctx=await resolveAuthenticatedAgencyForApi();
 if(!ctx.ok)return send({ok:false,error:ctx.error},ctx.status);
 if(request.headers.get('x-expected-agency-id')!==ctx.activeAgency.id)return send({ok:false,error:'The active agency changed. Reload before saving.'},409);
 if(ctx.activeMembership.role!=='owner')return send({ok:false,error:'Only owners can manage staff access.'},403);
 const {id}=await params;if(!isValidUuid(id))return send({ok:false,error:'Invalid membership.'},400);
 if(Number(request.headers.get('content-length')??0)>1024)return send({ok:false,error:'Request too large.'},413);
 let raw:unknown;
  try{raw=await readBoundedJson(request,1024);}catch(error){const failure=bodyError(error);return send({ok:false,error:failure.error},failure.status);}
 const d=validateStaffChange(raw);if(!d)return send({ok:false,error:'Invalid role or access transition.'},400);
 const {data,error}=await ctx.supabase.from('agency_memberships').update({role:d.role,status:d.status})
 .eq('agency_id',ctx.activeAgency.id).eq('id',id).neq('id',ctx.activeMembership.id)
 .eq('role',d.expectedRole).eq('status',d.expectedStatus)
 .select('id,agency_id,role,status').maybeSingle();
 if(error)return send({ok:false,error:'Unable to update staff access. Verify permissions and refresh.'},error.code==='42501'?403:503);
 if(!data)return send({ok:false,error:'Membership changed or is not eligible. Refresh and try again.'},409);
 return send({ok:true,agencyId:ctx.activeAgency.id,membership:data});
}
