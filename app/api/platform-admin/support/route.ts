import {NextResponse,type NextRequest} from 'next/server';
import {isTrustedOriginRequest} from '@/lib/agency/server';
import {readBoundedJson,bodyError} from '@/lib/auth/request-security';
import {NO_STORE_CACHE_HEADERS} from '@/lib/auth/validation';
import {getPlatformAdmin} from '@/lib/saas/server';
import {isUuid} from '@/lib/saas/customer-tools';
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:NO_STORE_CACHE_HEADERS});
export const dynamic='force-dynamic';
export async function POST(request:NextRequest){
 if(!isTrustedOriginRequest(request))return reply({ok:false,error:'Untrusted origin.'},403);
 const supabase=await getPlatformAdmin();if(!supabase)return reply({ok:false,error:'Administrator MFA required.'},403);
 let raw:unknown;try{raw=await readBoundedJson(request,6144);}catch(e){const f=bodyError(e);return reply({ok:false,error:f.error},f.status);}
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return reply({ok:false,error:'Invalid resolution.'},400);
 const r=raw as Record<string,unknown>;if(Object.keys(r).some(k=>!['id','resolution'].includes(k))||!isUuid(r.id)||typeof r.resolution!=='string'||r.resolution.trim().length<3||r.resolution.trim().length>1000)return reply({ok:false,error:'Invalid resolution.'},400);
 const {data,error}=await supabase.rpc('resolve_support_request',{p_id:r.id,p_resolution:r.resolution.trim()});
 if(error||!data)return reply({ok:false,error:'Resolution not confirmed. Reload.'},error?.code==='42501'?403:error?.code==='40001'?409:503);
 return reply({ok:true});
}
