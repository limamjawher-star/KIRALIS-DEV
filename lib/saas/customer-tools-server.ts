import {createSupabaseServerClient} from '@/lib/supabase/server';
import {getPlatformAdmin} from './server';
import type {SupportPage} from './customer-tools';
export async function listSupport(agencyId:string|null,offset:number){
 const supabase=agencyId===null?await getPlatformAdmin():await createSupabaseServerClient();
 if(!supabase)return null;
 const {data,error}=await supabase.rpc('list_support_requests',{p_agency_id:agencyId,p_offset:offset});
 return error||!data?null:data as SupportPage;
}
export async function onboardingProgress(agencyId:string){
 const supabase=await createSupabaseServerClient();
 const [vehicles,customers,reservations,team,subscription]=await Promise.all([
 supabase.from('vehicles').select('id',{count:'exact',head:true}).eq('agency_id',agencyId),
 supabase.from('customers').select('id',{count:'exact',head:true}).eq('agency_id',agencyId),
 supabase.from('reservations').select('id',{count:'exact',head:true}).eq('agency_id',agencyId),
 supabase.from('agency_memberships').select('id',{count:'exact',head:true}).eq('agency_id',agencyId).eq('status','active'),
 supabase.from('agency_subscriptions').select('approval_status').eq('agency_id',agencyId).maybeSingle()
 ]);
 const done=(r:{count:number|null;error:unknown},minimum=1)=>r.error||r.count===null?null:r.count>=minimum;
 return [{label:'Agency approval',href:'/settings/subscription',done:subscription.error||!subscription.data?null:subscription.data.approval_status==='approved'},
 {label:'Add first vehicle',href:'/vehicles',done:done(vehicles)},{label:'Add first customer',href:'/customers',done:done(customers)},{label:'Create first reservation',href:'/reservations',done:done(reservations)},{label:'Add another active staff member (optional)',href:'/team',done:done(team,2)}];
}
