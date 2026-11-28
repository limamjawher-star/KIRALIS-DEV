import {createSupabaseServerClient} from '@/lib/supabase/server';
import {parseOperationalReport,type ReportQuery} from './pagination';
export async function loadOperationalReport(a:string,q:ReportQuery){try{const db=await createSupabaseServerClient();const r=await db.rpc('operational_report_page',{p_agency_id:a,p_start:q.startDate,p_end:q.endDateExclusive,p_page:q.page,p_search:q.search,p_sort:q.sort});return r.error?null:parseOperationalReport(r.data,a,q);}catch{return null;}}
