import {NextResponse,type NextRequest} from 'next/server';
import {isTrustedOriginRequest} from '@/lib/agency/server';
import {NO_STORE_CACHE_HEADERS} from '@/lib/auth/validation';
import {readBoundedJson,bodyError} from '@/lib/auth/request-security';
import {getPlatformAdmin} from '@/lib/saas/server';
import {validateAgencyStatusInput} from '@/lib/saas/domain';
export const dynamic='force-dynamic';
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:NO_STORE_CACHE_HEADERS});
export async function POST(request:NextRequest){
 if(!isTrustedOriginRequest(request))return reply({ok:false,error:'Untrusted request origin.'},403);
 const supabase=await getPlatformAdmin();if(!supabase)return reply({ok:false,error:'Platform administrator required.'},403);
 let raw:unknown;try{raw=await readBoundedJson(request,1024);}catch(error){const f=bodyError(error);return reply({ok:false,error:f.error},f.status);}
 const input=validateAgencyStatusInput(raw);if(!input)return reply({ok:false,error:'Confirm a valid status change.'},400);
 const {data,error}=await supabase.rpc('set_commercial_agency_status',{p_agency_id:input.agencyId,p_version:input.version,p_status:input.status});
 if(error||!data)return reply({ok:false,error:'Status change not confirmed. Reload before retrying.'},error?.code==='42501'?403:['40001','23514'].includes(error?.code||'')?409:503);
 return reply({ok:true});
}
