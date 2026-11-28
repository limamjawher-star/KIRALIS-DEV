import {createSupabaseServerClient} from '@/lib/supabase/server';
import {parseDashboardPage,type DashboardQuery} from './pagination';
export async function loadDashboardPage(agencyId:string,q:DashboardQuery){
 try{
 const db=await createSupabaseServerClient();
 const {data,error}=await db.rpc('dashboard_analytics_page',{p_agency_id:agencyId,p_range:q.range,p_vehicle_id:q.focused,p_sort:q.sort,p_page:q.page});
 return error?null:parseDashboardPage(data,agencyId,q);
 }catch{return null;}
}
