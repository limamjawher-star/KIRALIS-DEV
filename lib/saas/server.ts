import {createSupabaseServerClient} from '@/lib/supabase/server';
import {getServerAgencyContext} from '@/lib/agency/server';
import type {SubscriptionRow,SubscriptionDirectory,CommercialAccess} from './domain';
export async function getPlatformAdmin(){
 const ctx=await getServerAgencyContext();
 if(!ctx.user||!ctx.user.email_confirmed_at)return null;
 const supabase=await createSupabaseServerClient();
 const {data,error}=await supabase.from('platform_administrators').select('user_id').eq('user_id',ctx.user.id).maybeSingle();
 return !error&&data?.user_id===ctx.user.id?supabase:null;
}
export async function getOwnerSubscription(agencyId:string){
 const supabase=await createSupabaseServerClient();
 const {data,error}=await supabase.from('agency_subscriptions').select('agency_id,trial_started_at,trial_ends_at,paid_plan,paid_started_at,paid_ends_at,version,updated_at,approval_status').eq('agency_id',agencyId).maybeSingle();
 return error||!data?null:data as SubscriptionRow;
}
export async function getSubscriptionDirectory(offset:number){
 const supabase=await getPlatformAdmin();
 if(!supabase)return {authorized:false as const,data:null};
 const {data,error}=await supabase.rpc('platform_commercial_overview',{p_offset:offset});
 return {authorized:true as const,data:error||!data?null:data as SubscriptionDirectory};
}

export async function getCommercialAccess(agencyId:string):Promise<CommercialAccess|null>{
 try{const supabase=await createSupabaseServerClient();const {data,error}=await supabase.rpc('agency_commercial_access',{p_agency_id:agencyId});if(error||!data||!['pending','suspended','trial','active','expired','unavailable'].includes(data.status)||typeof data.enforcement!=='boolean'||typeof data.read_only!=='boolean')return null;return data as CommercialAccess;}catch{return null;}
}
