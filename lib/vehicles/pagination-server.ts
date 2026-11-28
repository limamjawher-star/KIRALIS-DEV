import {createSupabaseServerClient} from '@/lib/supabase/server';
import {parseFleetPage,type FleetQuery} from './pagination';
export async function loadFleetPage(agencyId:string,q:FleetQuery){try{const db=await createSupabaseServerClient();const r=await db.rpc('fleet_workspace_page',{p_agency_id:agencyId,p_page:q.page,p_search:q.search,p_status:q.status,p_compliance:q.compliance,p_category:q.category,p_transmission:q.transmission,p_fuel:q.fuelType,p_sort:q.sortBy});return r.error?null:parseFleetPage(r.data,agencyId);}catch{return null;}}
