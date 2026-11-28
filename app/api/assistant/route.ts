import { readBoundedJson, bodyError } from '@/lib/auth/request-security';

import {NextResponse,type NextRequest} from 'next/server';
import {isTrustedOriginRequest} from '@/lib/agency/server';
import {NO_STORE_CACHE_HEADERS} from '@/lib/auth/validation';
import {resolveAuthenticatedAgencyForApi} from '@/lib/vehicles/server';
import {parseAssistantRequest,resolveTopic,allowedTopic} from '@/lib/assistant/domain';
import {loadAnswer} from '@/lib/assistant/server';
import {optionalGuidance} from '@/lib/assistant/gemini';
export const dynamic='force-dynamic';
const send=(body:object,status=200)=>NextResponse.json(body,{status,headers:NO_STORE_CACHE_HEADERS});
export async function POST(request:NextRequest){
 if(!request.headers.get('origin')||!isTrustedOriginRequest(request))return send({ok:false,error:'Untrusted origin.'},403);
 const ctx=await resolveAuthenticatedAgencyForApi();
 if(!ctx.ok)return send({ok:false,error:ctx.error},ctx.status);
 if(request.headers.get('x-expected-agency-id')!==ctx.activeAgency.id)return send({ok:false,error:'The active agency changed. Reload the assistant.'},409);
 if(Number(request.headers.get('content-length')??0)>2048)return send({ok:false,error:'Request too large.'},413);
 let raw:unknown;try{raw=await readBoundedJson(request,2048);}catch(error){const failure=bodyError(error);return send({ok:false,error:failure.error},failure.status);}
 const input=parseAssistantRequest(raw);if(!input)return send({ok:false,error:'Enter a question of up to 300 characters.'},400);
 const topic=input.topic??resolveTopic(input.question);
 if(!topic)return send({ok:false,error:'This assistant currently answers supported operational questions. Choose a suggested question.'},422);
 if(!allowedTopic(topic,ctx.activeMembership.role))return send({ok:false,error:'This topic requires owner or manager access.'},403);
 const answer=await loadAnswer(ctx,topic);
 const guidance=input.ai?await optionalGuidance(answer,ctx.activeMembership.role):null;
 return send({ok:true,agencyId:ctx.activeAgency.id,answer,guidance});
}
