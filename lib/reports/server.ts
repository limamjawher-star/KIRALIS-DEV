import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { ReportBookingRow, ReportVehicle } from './analytics';
import type { FinancialReportData, ReportEntry, CostLink } from './business-intelligence';

/** RLS-scoped and deliberately minimal booking projection for analytics. */
export async function listAgencyReportBookings(
  agencyId: string
): Promise<{ bookings: ReportBookingRow[]; limited: boolean; error: string | null }> {
  try {
    const supabase = await createSupabaseServerClient();
    // A bounded read protects the server from unexpectedly large agency histories.
    // Report UI states explicitly when a large dataset is not exhaustive.
    const { data, error, count } = await supabase.from('reservations')
      .select('id, reference_code, vehicle_id, status, pickup_at, return_at, total_minor, currency_code', { count: 'exact' })
      .eq('agency_id', agencyId)
      .order('pickup_at', { ascending: false })
      .order('id').limit(1000);
    if (error) return { bookings: [], limited: false, error: 'Unable to load booking report data.' };
    const rows = (data ?? []) as ReportBookingRow[];
    return { bookings: rows, limited: count === null || count !== rows.length, error: null };
  } catch {
    return { bookings: [], limited: false, error: 'Unable to load booking report data.' };
  }
}

export async function listReportFleet(agencyId:string){
 try{
 const db=await createSupabaseServerClient();
 const {data,error,count}=await db.from('vehicles').select('id,brand,model,plate_number,status',{count:'exact'}).eq('agency_id',agencyId).order('id').limit(1000);
 const vehicles=(data??[]) as ReportVehicle[];
 return {vehicles:error?[]:vehicles,limited:count===null||count!==vehicles.length,error:error?'Unable to load fleet report data.':null};
 }catch{return {vehicles:[],limited:false,error:'Unable to load fleet report data.'};}
}
/** Finance and cost attribution are independent. No notes, customer fields or actor IDs leave the server. */
export async function listReportFinance(agencyId:string):Promise<FinancialReportData>{
 try{
 const db=await createSupabaseServerClient();
 const [ledger,links]=await Promise.all([
 db.from('finance_entries').select('id,reservation_id,kind,amount_minor,currency_code,created_at',{count:'exact'}).eq('agency_id',agencyId).order('id').limit(1000),
 db.from('maintenance_events').select('vehicle_id,expense_id',{count:'exact'}).eq('agency_id',agencyId).eq('kind','complete').not('expense_id','is',null).order('id').limit(1000)
 ]);
 const entries=(ledger.data??[]) as ReportEntry[],costLinks=(links.data??[]) as CostLink[];
 const ledgerReady=!ledger.error&&ledger.count!==null&&ledger.count===entries.length;
 const linksReady=!links.error&&links.count!==null&&links.count===costLinks.length;
 return {entries:ledgerReady?entries:[],links:linksReady?costLinks:[],ledgerReady,linksReady};
 }catch{return {entries:[],links:[],ledgerReady:false,linksReady:false};}
}
