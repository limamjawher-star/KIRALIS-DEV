import {NextResponse} from 'next/server';
import {getOptionalSupabaseEnv} from '@/lib/supabase/env';
export const dynamic='force-dynamic';
let recent:{reachable:boolean;until:number}|null=null;
let pending:Promise<boolean>|null=null;
/** Public lightweight connectivity probe, not a schema or authenticated RLS test. */
async function reachable(){
 if(recent&&recent.until>Date.now())return recent.reachable;
 if(pending)return pending;
 const env=getOptionalSupabaseEnv(process.env);
 if(!env)return false;
 pending=(async()=>{
 let ok=false;
 try{const response=await fetch(env.url+'/auth/v1/settings',{headers:{apikey:env.publishableKey},cache:'no-store',signal:AbortSignal.timeout(4000)});ok=response.ok;}catch{}
 recent={reachable:ok,until:Date.now()+30000};return ok;
 })();
 try{return await pending;}finally{pending=null;}
}
export async function GET(){
 const ok=await reachable();
 return NextResponse.json({ok,connection:{reachable:ok}},{status:ok?200:503,headers:{'Cache-Control':'no-store'}});
}
