import {createSupabaseServerClient} from '@/lib/supabase/server';
import {parseMaintenancePage,type MaintenanceQuery} from './pagination';
export async function loadMaintenancePage(agencyId:string,q:MaintenanceQuery){
 try{const db=await createSupabaseServerClient();const r=await db.rpc('maintenance_workspace_page',{p_agency_id:agencyId,p_page:q.page,p_status:q.status,p_search:q.search,p_option_search:q.optionSearch});return r.error?null:parseMaintenancePage(r.data,agencyId);}catch{return null;}
}
