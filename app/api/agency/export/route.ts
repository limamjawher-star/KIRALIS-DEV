import {NextResponse,type NextRequest} from 'next/server';
import {resolveAuthenticatedAgencyForApi} from '@/lib/vehicles/server';
import {isTrustedOriginRequest} from '@/lib/agency/server';
import {readBoundedJson,bodyError} from '@/lib/auth/request-security';
import {NO_STORE_CACHE_HEADERS} from '@/lib/auth/validation';
import {datasets,isDataset,EXPORT_LIMIT,EXPORT_MAX_BYTES,exportComplete,isUuid,validateSnapshot} from '@/lib/saas/customer-tools';
const reply=(body:object,status:number)=>NextResponse.json(body,{status,headers:NO_STORE_CACHE_HEADERS});
export const dynamic='force-dynamic';
export async function POST(request:NextRequest){
 if(!isTrustedOriginRequest(request))return reply({error:'Untrusted origin.'},403);
 const ctx=await resolveAuthenticatedAgencyForApi();if(!ctx.ok)return reply({error:'Sign in again.'},ctx.status);
 if(ctx.activeMembership.role!=='owner')return reply({error:'Agency owner required.'},403);
 if(request.headers.get('x-expected-agency-id')!==ctx.activeAgency.id)return reply({error:'Agency changed. Reload.'},409);
 let raw:unknown;try{raw=await readBoundedJson(request,512);}catch(e){const f=bodyError(e);return reply({error:f.error},f.status);}
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return reply({error:'Choose a dataset.'},400);
 const r=raw as Record<string,unknown>;if(Object.keys(r).some(k=>k!=='dataset'&&k!=='after'&&k!=='mode')||!isDataset(r.dataset)||(r.after!==undefined&&!isUuid(r.after))||(r.mode!==undefined&&r.mode!=='snapshot'&&r.mode!=='parts')||(r.mode==='snapshot'&&r.after!==undefined))return reply({error:'Choose a dataset.'},400);
 if(r.mode==='snapshot'){
  const response=await ctx.supabase.rpc('agency_export_snapshot',{p_agency_id:ctx.activeAgency.id,p_dataset:r.dataset});
  const snapshot=response.error?null:validateSnapshot(response.data,ctx.activeAgency.id,r.dataset);
  if(!snapshot)return reply({error:'Snapshot export unavailable. Retry later.'},503);
  if(snapshot.tooLarge)return reply({error:'Dataset exceeds the single-snapshot limit. Choose multipart export; its parts are not snapshot-consistent.'},413);
  const payload=JSON.stringify({format:'kiralis-portability-v3',agency_id:ctx.activeAgency.id,dataset:r.dataset,exported_at:snapshot.exportedAt,count:snapshot.count,snapshot:true,records:snapshot.records});
  if(new TextEncoder().encode(payload).byteLength>EXPORT_MAX_BYTES)return reply({error:'Snapshot exceeds file size limit. Choose multipart export.'},413);
  return new NextResponse(payload,{headers:{...NO_STORE_CACHE_HEADERS,'Content-Type':'application/json; charset=utf-8','Content-Disposition':'attachment; filename="kiralis-'+r.dataset+'-snapshot.json"','X-Content-Type-Options':'nosniff','X-Kiralis-Next-Cursor':''}});
 }
 // Widen only after runtime allowlist validation to avoid recursive query-type expansion.
 const table:string=r.dataset;
 const columns:string=datasets[r.dataset].columns;
 let query=ctx.supabase.from(table).select(columns,{count:'exact'}).eq('agency_id',ctx.activeAgency.id).order('id').limit(EXPORT_LIMIT);
 if(isUuid(r.after))query=query.gt('id',r.after);
 const {data,count,error}=await query;
 if(error||count===null)return reply({error:'Export unavailable. Check access and retry.'},503);
 const records=(data??[]) as unknown as Record<string,unknown>[];
 if(!exportComplete(Math.min(count,EXPORT_LIMIT),records.length)||records.some(row=>!isUuid(row.id)))return reply({error:'Incomplete export page. Retry; no file generated.'},503);
 const last=records.at(-1)?.id;
 const next=count>records.length&&isUuid(last)?last:null;
 const payload=JSON.stringify({format:'kiralis-portability-v2',agency_id:ctx.activeAgency.id,dataset:r.dataset,exported_at:new Date().toISOString(),count:records.length,remaining:count-records.length,after:r.after??null,next,records});
 if(new TextEncoder().encode(payload).byteLength>EXPORT_MAX_BYTES)return reply({error:'Export exceeds file size limit. Contact support.'},413);
 return new NextResponse(payload,{headers:{...NO_STORE_CACHE_HEADERS,'Content-Type':'application/json; charset=utf-8','Content-Disposition':'attachment; filename="kiralis-'+r.dataset+'.json"','X-Content-Type-Options':'nosniff','X-Kiralis-Next-Cursor':next??''}});
}
