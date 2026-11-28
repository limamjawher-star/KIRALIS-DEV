import {createSupabaseServerClient} from '@/lib/supabase/server';
import {parseCustomerDirectoryPage,type CustomerDirectoryQuery} from './pagination';
export async function loadCustomerDirectoryPage(agencyId:string,q:CustomerDirectoryQuery){
 try{
 const db=await createSupabaseServerClient();
 const {data,error}=await db.rpc('customer_directory_page',{p_agency_id:agencyId,p_page:q.page,p_type:q.customerType,p_sort:q.sortBy,p_search:q.search});
 return error?null:parseCustomerDirectoryPage(data,agencyId);
 }catch{return null;}
}
