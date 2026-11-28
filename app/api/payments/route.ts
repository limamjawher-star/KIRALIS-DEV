import { readBoundedJson, bodyError } from '@/lib/auth/request-security';

import { NextResponse,type NextRequest } from 'next/server';
import { isTrustedOriginRequest } from '@/lib/agency/server';
import { NO_STORE_CACHE_HEADERS } from '@/lib/auth/validation';
import { resolveAuthenticatedAgencyForApi } from '@/lib/vehicles/server';
import { canManageFinance,validateFinanceDraft,sameEntry,ENTRY_COLUMNS,type FinanceEntry } from '@/lib/finance/domain';
export const dynamic='force-dynamic';
const respond=(body:object,status=200)=>NextResponse.json(body,{status,headers:NO_STORE_CACHE_HEADERS});
export async function POST(request:NextRequest){
 if(!request.headers.get('origin')||!isTrustedOriginRequest(request))return respond({ok:false,error:'Untrusted origin.'},403);
 const ctx=await resolveAuthenticatedAgencyForApi();
 if(!ctx.ok)return respond({ok:false,error:ctx.error},ctx.status);
 if(request.headers.get('x-expected-agency-id')!==ctx.activeAgency.id)return respond({ok:false,error:'The active agency changed. Reload before saving.'},409);
 if(!canManageFinance(ctx.activeMembership.role))return respond({ok:false,error:'Finance requires owner or manager access.'},403);
 if(ctx.activeAgency.currency_code!=='TND')return respond({ok:false,error:'Only TND agencies are supported.'},400);
 if(Number(request.headers.get('content-length')??0)>4096)return respond({ok:false,error:'Request too large.'},413);
 let raw:unknown;
 try{raw=await readBoundedJson(request,4096);}catch(error){const failure=bodyError(error);return respond({ok:false,error:failure.error},failure.status);}
 const draft=validateFinanceDraft(raw);
 if(!draft)return respond({ok:false,error:'Invalid finance entry.'},400);
 const lookup=()=>ctx.supabase.from('finance_entries').select(ENTRY_COLUMNS).eq('agency_id',ctx.activeAgency.id).eq('request_id',draft.requestId).maybeSingle();
 const prior=await lookup();
 if(prior.error)return respond({ok:false,error:'Ledger unavailable. No entry recorded by this request.'},503);
 if(prior.data)return sameEntry(prior.data as unknown as FinanceEntry,draft)?respond({ok:true,entry:prior.data}):respond({ok:false,error:'Request key already used for different details.'},409);
 const {data,error}=await ctx.supabase.from('finance_entries').insert({agency_id:ctx.activeAgency.id,reservation_id:draft.reservationId,request_id:draft.requestId,kind:draft.kind,amount_minor:draft.amountMinor,method:draft.method,memo:draft.memo}).select(ENTRY_COLUMNS).single();
 if(error){
  const retry=await lookup();
  if(retry.data&&sameEntry(retry.data as unknown as FinanceEntry,draft))return respond({ok:true,entry:retry.data});
  return respond({ok:false,error:error.code==='23514'?'Amount or reservation is not eligible. Refresh balances.':error.code==='42501'?'Permission denied.':'Entry not confirmed. Retry the same request to check whether it was saved.'},error.code==='23514'?409:error.code==='42501'?403:503);
 }
 return respond({ok:true,entry:data},201);
}
