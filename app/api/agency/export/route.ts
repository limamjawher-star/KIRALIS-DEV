import {NextResponse,type NextRequest} from 'next/server';
import {resolveAuthenticatedAgencyForApi} from '@/lib/vehicles/server';
import {isTrustedOriginRequest} from '@/lib/agency/server';
import {readBoundedJson,bodyError} from '@/lib/auth/request-security';
import {NO_STORE_CACHE_HEADERS} from '@/lib/auth/validation';
import {datasets,isDataset,EXPORT_LIMIT,EXPORT_MAX_BYTES,exportComplete} from '@/lib/saas/customer-tools';
const reply=(body:object,status:number)=>NextResponse.json(body,{status,headers:NO_STORE_CACHE_HEADERS});
export const dynamic='force-dynamic';
export async function POST(request:NextRequest){
 if(!isTrustedOriginRequest(request))return reply({error:'Untrusted origin.'},403);
 const ctx=await resolveAuthenticatedAgencyForApi();if(!ctx.ok)return reply({error:'Sign in again.'},ctx.status);
 if(ctx.activeMembership.role!=='owner')return reply({error:'Agency owner required.'},403);
 if(request.headers.get('x-expected-agency-id')!==ctx.activeAgency.id)return reply({error:'Agency changed. Reload.'},409);
 let raw:unknown;try{raw=await readBoundedJson(request,512);}catch(e){const f=bodyError(e);return reply({error:f.error},f.status);}
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return reply({error:'Choose a dataset.'},400);
 const r=raw as Record<string,unknown>;if(Object.keys(r).length!==1||!isDataset(r.dataset))return reply({error:'Choose a dataset.'},400);
 // Widen only after runtime allowlist validation to avoid recursive query-type expansion.
 const table:string=r.dataset;
 const columns:string=datasets[r.dataset].columns;
 const {data,count,error}=await ctx.supabase.from(table).select(columns,{count:'exact'}).eq('agency_id',ctx.activeAgency.id).order('id').limit(EXPORT_LIMIT);
 if(error)return reply({error:'Export unavailable. Check access and retry.'},503);
 if(!exportComplete(count,data?.length??0))return reply({error:'Dataset exceeds the current export limit or is incomplete. Contact support; no partial file was generated.'},413);
 const payload=JSON.stringify({format:'kiralis-portability-v1',agency_id:ctx.activeAgency.id,dataset:r.dataset,exported_at:new Date().toISOString(),count,records:data??[]});
 if(new TextEncoder().encode(payload).byteLength>EXPORT_MAX_BYTES)return reply({error:'Export exceeds file size limit. Contact support.'},413);
 return new NextResponse(payload,{headers:{...NO_STORE_CACHE_HEADERS,'Content-Type':'application/json; charset=utf-8','Content-Disposition':'attachment; filename="kiralis-'+r.dataset+'.json"','X-Content-Type-Options':'nosniff'}});
}
