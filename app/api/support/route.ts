import {NextResponse,type NextRequest} from 'next/server';
import {resolveAuthenticatedAgencyForApi} from '@/lib/vehicles/server';
import {isTrustedOriginRequest} from '@/lib/agency/server';
import {readBoundedJson,bodyError} from '@/lib/auth/request-security';
import {NO_STORE_CACHE_HEADERS} from '@/lib/auth/validation';
import {supportInput} from '@/lib/saas/customer-tools';
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:NO_STORE_CACHE_HEADERS});
export const dynamic='force-dynamic';
export async function POST(request:NextRequest){
 if(!isTrustedOriginRequest(request))return reply({ok:false,error:'Untrusted origin.'},403);
 const ctx=await resolveAuthenticatedAgencyForApi();if(!ctx.ok)return reply({ok:false,error:'Sign in again.'},ctx.status);
 if(ctx.activeMembership.role!=='owner')return reply({ok:false,error:'Agency owner required.'},403);
 if(request.headers.get('x-expected-agency-id')!==ctx.activeAgency.id)return reply({ok:false,error:'Agency changed. Reload.'},409);
 let raw:unknown;try{raw=await readBoundedJson(request,8192);}catch(e){const f=bodyError(e);return reply({ok:false,error:f.error},f.status);}
 const input=supportInput(raw);if(!input)return reply({ok:false,error:'Check the subject, category and description.'},400);
 const {data,error}=await ctx.supabase.rpc('create_support_request',{p_agency_id:ctx.activeAgency.id,p_request_key:input.key,p_category:input.category,p_subject:input.subject,p_description:input.description});
 if(error||!data)return reply({ok:false,error:error?.code==='23514'?'Support request limit reached. Review existing requests.':'Request not confirmed. Reload to check history.'},error?.code==='42501'?403:['23505','23514'].includes(error?.code||'')?409:503);
 return reply({ok:true,id:data},201);
}
