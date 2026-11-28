import {NextResponse,type NextRequest} from 'next/server';
import {isTrustedOriginRequest} from '@/lib/agency/server';
import {NO_STORE_CACHE_HEADERS} from '@/lib/auth/validation';
import {readBoundedJson,bodyError} from '@/lib/auth/request-security';
import {getPlatformAdmin} from '@/lib/saas/server';
import {validateTermInput} from '@/lib/saas/domain';
export const dynamic='force-dynamic';
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:NO_STORE_CACHE_HEADERS});
export async function POST(request:NextRequest){
 if(!isTrustedOriginRequest(request))return reply({ok:false,error:'Untrusted request origin.'},403);
 const supabase=await getPlatformAdmin();if(!supabase)return reply({ok:false,error:'Platform administrator required.'},403);
 let raw:unknown;try{raw=await readBoundedJson(request,2048);}catch(error){const f=bodyError(error);return reply({ok:false,error:f.error},f.status);}
 const input=validateTermInput(raw);if(!input)return reply({ok:false,error:'Confirm the external payment and enter a valid reference.'},400);
 const {data,error}=await supabase.rpc('record_subscription_term',{p_agency_id:input.agencyId,p_version:input.version,p_plan:input.plan,p_reference:input.reference});
 if(error||!data){
 const conflict=['40001','23505','23514'].includes(error?.code||'');
 return reply({ok:false,error:conflict?'Term not recorded: reload, check the reference and current paid period.':'Could not confirm the term. Reload before retrying.'},conflict?409:error?.code==='42501'?403:503);
 }
 return reply({ok:true});
}
