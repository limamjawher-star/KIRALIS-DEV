
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { ENTRY_COLUMNS,type FinanceEntry,type FinanceBooking } from './domain';
export async function loadFinance(agencyId:string){
 const db=await createSupabaseServerClient();
 const [ledger,bookings]=await Promise.all([
 db.from('finance_entries').select(ENTRY_COLUMNS,{count:'exact'}).eq('agency_id',agencyId).order('created_at',{ascending:false}).order('id').limit(1000),
 db.from('reservations').select('id,reference_code,status,total_minor,deposit_minor,currency_code',{count:'exact'}).eq('agency_id',agencyId).eq('currency_code','TND').order('pickup_at',{ascending:false}).order('id').limit(1000)
 ]);
 const error=ledger.error||bookings.error;
 const entries=(ledger.data??[]) as unknown as FinanceEntry[];
 const rows=(bookings.data??[]) as FinanceBooking[];
 const limited=ledger.count===null||bookings.count===null||ledger.count>entries.length||bookings.count>rows.length;
 return {entries:error?[]:entries,bookings:error?[]:rows,limited,error:error?'Finance data unavailable. Verify the finance migration and refresh.':null};
}
