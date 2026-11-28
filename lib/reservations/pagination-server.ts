import {createSupabaseServerClient} from '@/lib/supabase/server';
import {parseReservationPage,type ReservationQuery} from './pagination';
export async function loadReservationPage(agencyId:string,q:ReservationQuery){try{const db=await createSupabaseServerClient();const r=await db.rpc('reservation_workspace_page',{p_agency_id:agencyId,p_page:q.page,p_status:q.status,p_search:q.search,p_vehicle_search:q.vehicleSearch,p_customer_search:q.customerSearch});return r.error?null:parseReservationPage(r.data,agencyId);}catch{return null;}}
