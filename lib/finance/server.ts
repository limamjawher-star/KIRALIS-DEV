import {createSupabaseServerClient} from '@/lib/supabase/server';
import {emptyFinancePage,parseFinancePage,type FinanceQuery,type FinancePageData} from './pagination';
export async function loadFinance(agencyId:string,query:FinanceQuery):Promise<FinancePageData>{
 try{
  const db=await createSupabaseServerClient();
  const {data,error}=await db.rpc('finance_workspace_page',{p_agency_id:agencyId,p_page:query.page,p_kind:query.kind,p_search:query.search,p_booking_search:query.bookingSearch});
  if(!error){const parsed=parseFinancePage(data,agencyId);if(parsed)return parsed;}
 }catch{/* Fail closed: never present unavailable totals as zero. */}
 return emptyFinancePage('Finance data unavailable. Verify the pagination migration and refresh.');
}
