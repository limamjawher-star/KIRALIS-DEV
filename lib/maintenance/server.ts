
import {createSupabaseServerClient} from '@/lib/supabase/server';
import {COLUMNS,type MaintenanceEvent,type Expense} from './domain';
export async function loadMaintenance(agencyId:string){
 try{
 const db=await createSupabaseServerClient();
 const [events,expenses]=await Promise.all([
 db.from('maintenance_events').select(COLUMNS,{count:'exact'}).eq('agency_id',agencyId).order('created_at',{ascending:false}).order('id').limit(1000),
 db.from('finance_entries').select('id,amount_minor,memo,created_at',{count:'exact'}).eq('agency_id',agencyId).eq('kind','expense').order('created_at',{ascending:false}).order('id').limit(1000)
 ]);
 const rows=(events.data??[]) as unknown as MaintenanceEvent[],costs=(expenses.data??[]) as Expense[];
 const error=events.error||expenses.error?'Maintenance or finance records unavailable. Verify database migrations.':null;
 return {events:error?[]:rows,expenses:error?[]:costs,error,limited:events.count===null||expenses.count===null||events.count>rows.length||expenses.count>costs.length};
 }catch{return {events:[],expenses:[],error:'Unable to load maintenance records.',limited:false};}
}
