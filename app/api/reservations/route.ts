import { readBoundedJson, bodyError } from '@/lib/auth/request-security';
import { NextResponse, type NextRequest } from 'next/server';
import { isTrustedOriginRequest } from '@/lib/agency/server';
import { NO_STORE_CACHE_HEADERS } from '@/lib/auth/validation';
import { resolveAuthenticatedAgencyForApi } from '@/lib/vehicles/server';
import {
  createAgencyReservation,
  RESERVATION_SELECT_COLUMNS,
  RESERVATION_LIST_LIMIT,
} from '@/lib/reservations/server';

export const dynamic = 'force-dynamic';

export async function GET(request:NextRequest) {
  const ctx = await resolveAuthenticatedAgencyForApi();
  if (!ctx.ok) return NextResponse.json(
    { ok: false, error: ctx.error },
    { status: ctx.status, headers: NO_STORE_CACHE_HEADERS }
  );
  const { data, error, count } = await ctx.supabase.from('reservations')
    .select(RESERVATION_SELECT_COLUMNS,{count:'exact'})
    .eq('agency_id', ctx.activeAgency.id)
    .order('pickup_at', { ascending: false })
    .order('id', { ascending: true })
    .limit(RESERVATION_LIST_LIMIT + 1);
  if (error) return NextResponse.json(
    { ok: false, error: 'Unable to load reservations.' },
    { status: 500, headers: NO_STORE_CACHE_HEADERS }
  );
  const rows=(data??[]).slice(0,RESERVATION_LIST_LIMIT);
  const reference=request.nextUrl.searchParams.get('reference');
  if(reference&&reference.length<=120){
    const exact=await ctx.supabase.from('reservations').select(RESERVATION_SELECT_COLUMNS).eq('agency_id',ctx.activeAgency.id).eq('reference_code',reference).maybeSingle();
    if(exact.error)return NextResponse.json({ok:false,error:'Unable to load the requested booking.'},{status:503,headers:NO_STORE_CACHE_HEADERS});
    if(exact.data){const found=exact.data as unknown as {id:string};if(!rows.some(r=>(r as unknown as {id:string}).id===found.id))rows.unshift(exact.data);}
  }
  return NextResponse.json(
    { ok: true, agencyId: ctx.activeAgency.id, reservations: rows, limited: count === null || count > Math.min((data ?? []).length, RESERVATION_LIST_LIMIT) },
    { headers: NO_STORE_CACHE_HEADERS }
  );
}

export async function POST(request: NextRequest) {
  if (!isTrustedOriginRequest(request)) return NextResponse.json(
    { ok: false, error: 'Untrusted request origin.' },
    { status: 403, headers: NO_STORE_CACHE_HEADERS }
  );
  const ctx = await resolveAuthenticatedAgencyForApi();
  if (!ctx.ok) return NextResponse.json(
    { ok: false, error: ctx.error },
    { status: ctx.status, headers: NO_STORE_CACHE_HEADERS }
  );
  if(request.headers.get('x-expected-agency-id')!==ctx.activeAgency.id)return NextResponse.json({ok:false,error:'The active agency changed. Reload before continuing.'},{status:409,headers:NO_STORE_CACHE_HEADERS});
  if (Number(request.headers.get('content-length') ?? 0) > 8192)
    return NextResponse.json({ ok: false, error: 'Request too large.' },
      { status: 413, headers: NO_STORE_CACHE_HEADERS });

  let body: unknown;
  try { body = await readBoundedJson(request,8192); }
  catch (error) { const failure=bodyError(error); return NextResponse.json({ok:false,error:failure.error},{status:failure.status,headers:NO_STORE_CACHE_HEADERS}); }
  const result = await createAgencyReservation(ctx.supabase, {
    agencyId: ctx.activeAgency.id, userId: ctx.user.id,
    timeZone: ctx.activeAgency.timezone, currencyCode: ctx.activeAgency.currency_code,
    raw: body,
  });
  return result.ok
    ? NextResponse.json({ ok: true, reservation: result.data },
      { status: 201, headers: NO_STORE_CACHE_HEADERS })
    : NextResponse.json({ ok: false, error: result.error },
      { status: result.status, headers: NO_STORE_CACHE_HEADERS });
}
