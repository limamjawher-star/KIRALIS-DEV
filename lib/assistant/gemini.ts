
import 'server-only';
import type {Answer} from './domain';
export function geminiEnabled(){return process.env.KIRALIS_ENABLE_GEMINI==='true'&&Boolean(process.env.GEMINI_API_KEY?.trim())&&/^gemini-[a-z0-9.-]{1,80}$/.test(process.env.GEMINI_MODEL??'');}
// Process-local best-effort cap only. Provider quota/budget limits are required before enabling.
let lastCall=0;let inFlight=false;
export async function optionalGuidance(answer:Answer,role:string):Promise<string|null>{
 if(role!=='owner'||!geminiEnabled()||!answer.ready||!['fleet','dispatch','documents','maintenance'].includes(answer.topic)||inFlight||Date.now()-lastCall<30000)return null;
 // All facts are server-generated numeric aggregate counts. Never send raw questions,
 // IDs, dates, company details, notes, financial facts or customer records.
 if(answer.facts.some(f=>!/^\d{1,9}$/.test(f.value)))return null;
 inFlight=true;lastCall=Date.now();
 try{
 const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+process.env.GEMINI_MODEL+':generateContent',{
 method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':process.env.GEMINI_API_KEY!},
 body:JSON.stringify({contents:[{parts:[{text:'Suggest up to three short practical next steps for a car rental agency based on these aggregate operational counts. Do not repeat numbers, invent facts, claim compliance, recommend automatic changes or give legal or financial advice. Plain text only. Topic: '+answer.topic+'; counts: '+JSON.stringify(answer.facts)}]}],generationConfig:{maxOutputTokens:350,temperature:0.2}}),
 cache:'no-store',signal:AbortSignal.timeout(8000)});
 if(!response.ok)return null;
 const data=await response.json() as {candidates?:{content?:{parts?:{text?:string;thought?:boolean}[]}}[]};
 const text=data.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text??'').join(' ').trim();
 return text?text.slice(0,1200):null;
 }catch{return null;}finally{inFlight=false;}
}
