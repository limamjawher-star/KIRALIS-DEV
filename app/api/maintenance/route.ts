import { readBoundedJson, bodyError } from '@/lib/auth/request-security';

import {NextResponse,type NextRequest} from 'next/server';
import {isTrustedOriginRequest} from '@/lib/agency/server';
import {NO_STORE_CACHE_HEADERS} from '@/lib/auth/validation';
import {resolveAuthenticatedAgencyForApi} from '@/lib/vehicles/server';
import {canManageFinance} from '@/lib/finance/domain';
import {validateMaintenance,sameMaintenance,COLUMNS,type MaintenanceEvent} from '@/lib/maintenance/domain';
export const dynamic='force-dynamic';
const send=(body:object,status=200)=>NextResponse.json(body,{status,headers:NO_STORE_CACHE_HEADERS});
export async function POST(request:NextRequest){
 if(!request.headers.get('origin')||!isTrustedOriginRequest(request))return send({ok:false,error:'Untrusted origin.'},403);
 const ctx=await resolveAuthenticatedAgencyForApi();
 if(!ctx.ok)return send({ok:false,error:ctx.error},ctx.status);
 if(request.headers.get('x-expected-agency-id')!==ctx.activeAgency.id)return send({ok:false,error:'The active agency changed. Reload before saving.'},409);
 if(!canManageFinance(ctx.activeMembership.role))return send({ok:false,error:'Owner or manager access required.'},403);
 if(Number(request.headers.get('content-length')??0)>4096)return send({ok:false,error:'Request too large.'},413);
 let raw:unknown;try{raw=await readBoundedJson(request,4096);}catch(error){const failure=bodyError(error);return send({ok:false,error:failure.error},failure.status);}
 const d=validateMaintenance(raw);if(!d)return send({ok:false,error:'Invalid maintenance details.'},400);
 const prior=()=>ctx.supabase.from('maintenance_events').select(COLUMNS).eq('agency_id',ctx.activeAgency.id).eq('request_id',d.requestId).maybeSingle();
 const existing=await prior();
 if(existing.error)return send({ok:false,error:'Maintenance registry unavailable.'},503);
 if(existing.data)return sameMaintenance(existing.data as unknown as MaintenanceEvent,d)?send({ok:true,event:existing.data}):send({ok:false,error:'Request key already used.'},409);
 const {data,error}=await ctx.supabase.from('maintenance_events').insert({agency_id:ctx.activeAgency.id,vehicle_id:d.vehicleId,request_id:d.requestId,kind:d.kind,schedule_id:d.scheduleId,title:d.title,due_date:d.dueDate,due_odometer_km:d.dueKm,observed_odometer_km:d.observedKm,provider:d.provider,notes:d.notes,expense_id:d.expenseId}).select(COLUMNS).single();
 if(error){const retry=await prior();if(retry.data&&sameMaintenance(retry.data as unknown as MaintenanceEvent,d))return send({ok:true,event:retry.data});return send({ok:false,error:error.code==='23505'?'Schedule already resolved or expense already linked.':error.code==='23514'||error.code==='23503'?'Vehicle, schedule or expense is invalid.':error.code==='42501'?'Permission denied.':'Save not confirmed. Retry the same request.'},['23505','23514','23503'].includes(error.code)?409:error.code==='42501'?403:503);}
 return send({ok:true,event:data},201);
}
