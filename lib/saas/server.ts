import {createSupabaseServerClient} from '@/lib/supabase/server';
import {receiptColumns,isReceiptId} from './domain';
import {getServerAgencyContext} from '@/lib/agency/server';
import type {SubscriptionRow,SubscriptionDirectory,CommercialAccess,RenewalQueue,SubscriptionReceipt} from './domain';
export async function getRegisteredPlatformAdmin(){
 const ctx=await getServerAgencyContext();
 if(!ctx.user||!ctx.user.email_confirmed_at)return null;
 const supabase=await createSupabaseServerClient();
 const {data,error}=await supabase.from('platform_administrators').select('user_id').eq('user_id',ctx.user.id).maybeSingle();
 return !error&&data?.user_id===ctx.user.id?supabase:null;
}
export async function getPlatformAdmin(){
 const supabase=await getRegisteredPlatformAdmin();if(!supabase)return null;
 const {data,error}=await supabase.auth.mfa.getAuthenticatorAssuranceLevel();return !error&&data?.currentLevel==='aal2'?supabase:null;
}
export async function getOwnerSubscription(agencyId:string){
 const supabase=await createSupabaseServerClient();
 const {data,error}=await supabase.from('agency_subscriptions').select('agency_id,trial_started_at,trial_ends_at,paid_plan,paid_started_at,paid_ends_at,version,updated_at,approval_status').eq('agency_id',agencyId).maybeSingle();
 return error||!data?null:data as SubscriptionRow;
}
export async function getSubscriptionDirectory(offset:number){
 const supabase=await getRegisteredPlatformAdmin();
 if(!supabase)return {authorized:false as const,mfaRequired:false,data:null};
 const assurance=await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
 if(assurance.error||assurance.data?.currentLevel!=='aal2')return {authorized:true as const,mfaRequired:true,data:null};
 const {data,error}=await supabase.rpc('platform_commercial_overview',{p_offset:offset});
 return {authorized:true as const,mfaRequired:false,data:error||!data?null:data as SubscriptionDirectory};
}

export async function getCommercialAccess(agencyId:string):Promise<CommercialAccess|null>{
 try{const supabase=await createSupabaseServerClient();const {data,error}=await supabase.rpc('agency_commercial_access',{p_agency_id:agencyId});if(error||!data||!['pending','suspended','trial','active','expired','unavailable'].includes(data.status)||typeof data.enforcement!=='boolean'||typeof data.read_only!=='boolean')return null;return data as CommercialAccess;}catch{return null;}
}

export async function getRenewalQueue(offset:number){
 const supabase=await getPlatformAdmin();if(!supabase)return null;
 const {data,error}=await supabase.rpc('platform_renewal_queue',{p_offset:offset});return error||!data?null:data as RenewalQueue;
}
export async function listOwnerReceipts(agencyId:string,offset:number){
 const supabase=await createSupabaseServerClient();
 const {data,count,error}=await supabase.from('subscription_term_events').select(receiptColumns,{count:'exact'}).eq('agency_id',agencyId).order('recorded_at',{ascending:false}).order('id').range(offset,offset+24);
 return error||count===null?null:{rows:(data??[]) as SubscriptionReceipt[],total:count};
}
export async function getOwnerReceipt(agencyId:string,id:string){
 if(!isReceiptId(id))return null;
 const supabase=await createSupabaseServerClient();
 const {data,error}=await supabase.from('subscription_term_events').select(receiptColumns).eq('agency_id',agencyId).eq('id',id).maybeSingle();
 return error||!data?null:data as SubscriptionReceipt;
}
