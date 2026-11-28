import {createSupabaseServerClient} from '@/lib/supabase/server';
import {parseReservationPage,type ReservationQuery} from './pagination';
export async function loadReservationPage(agencyId:string,q:ReservationQuery){
 try{
 const db=await createSupabaseServerClient();
 const r=await db.rpc('reservation_workspace_page',{p_agency_id:agencyId,p_page:q.page,p_status:q.status,p_search:q.search,p_vehicle_search:q.vehicleSearch,p_customer_search:q.customerSearch});
 const data=r.error?null:parseReservationPage(r.data,agencyId);if(!data)return null;
 // Reload explicitly requested options within the current tenant.
 if(q.start?.vehicleId&&!data.vehicleOptions.includes(q.start.vehicleId)){
  const result=await db.from('vehicles').select('id,brand,model,plate_number,status').eq('agency_id',agencyId).eq('id',q.start.vehicleId).maybeSingle();
  const v=result.data as unknown as (typeof data.vehicles)[number]|null;
  if(!result.error&&v&&v.status!=='retired'&&v.status!=='maintenance'){data.vehicles=[...data.vehicles.filter(x=>x.id!==v.id),v];data.vehicleOptions=[...data.vehicleOptions,v.id];}
 }
 if(q.start?.customerId&&!data.customerOptions.includes(q.start.customerId)){
  const result=await db.from('customers').select('id,customer_type,company_name,full_name').eq('agency_id',agencyId).eq('id',q.start.customerId).maybeSingle();
  const c=result.data as unknown as (typeof data.customers)[number]|null;
  if(!result.error&&c){data.customers=[...data.customers.filter(x=>x.id!==c.id),c];data.customerOptions=[...data.customerOptions,c.id];}
 }
 return data;
 }catch{return null;}
}
