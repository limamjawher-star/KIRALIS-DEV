
import {createSupabaseServerClient} from '@/lib/supabase/server';
export type AuditEvent={id:string;action:string;entity_type:string;created_at:string};
export async function listAuditHistory(agencyId:string){
 try{
 const db=await createSupabaseServerClient();
 const {data,error,count}=await db.from('audit_logs').select('id,action,entity_type,created_at',{count:'exact'}).eq('agency_id',agencyId).order('created_at',{ascending:false}).order('id').limit(100);
 const events=(data??[]) as AuditEvent[];
 return {events:error?[]:events,error:error?'Audit history unavailable.':null,limited:count===null||count>events.length};
 }catch{return {events:[],error:'Audit history unavailable.',limited:false};}
}
