
/** Browser mutations require an explicit same-origin header; no forwarded-host override. */
export function trustedMutationOrigin(headers: Pick<Headers,'get'>, requestUrl: string): boolean {
 const raw=headers.get('origin');
 if(!raw||raw==='null'||headers.get('sec-fetch-site')==='cross-site')return false;
 try{
 const origin=new URL(raw),target=new URL(requestUrl);
 if(!['http:','https:'].includes(origin.protocol)||origin.origin!==raw||origin.username||origin.password)return false;
 const host=headers.get('host')??target.host;
 if(!host||host.includes(',')||origin.host.toLowerCase()!==host.toLowerCase())return false;
 // Behind the hosting proxy the runtime URL can be HTTP; only accept explicit valid scheme.
 const forwarded=headers.get('x-forwarded-proto');
 const protocol=forwarded===null?target.protocol:forwarded==='https'?'https:':forwarded==='http'?'http:':'';
 return origin.protocol===protocol;
 }catch{return false;}
}
export class RequestBodyError extends Error {
 constructor(public readonly status:400|413|415){super(status===413?'Request too large.':status===415?'Expected application/json.':'Invalid request JSON.');}
}
/** Bound actual streamed bytes, including requests without Content-Length. */
export async function readBoundedJson(request:Request,maxBytes:number):Promise<unknown>{
 const contentType=request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
 if(contentType!=='application/json')throw new RequestBodyError(415);
 const size=request.headers.get('content-length');
 if(size!==null&&(!/^\d+$/.test(size)||Number(size)>maxBytes))throw new RequestBodyError(413);
 if(!request.body)throw new RequestBodyError(400);
 const reader=request.body.getReader();
 const chunks:Uint8Array[]=[];let total=0;
 try{
 while(true){
 const {done,value}=await reader.read();if(done)break;
 total+=value.byteLength;
 if(total>maxBytes){void reader.cancel().catch(()=>{});throw new RequestBodyError(413);}
 chunks.push(value);
 }
 const bytes=new Uint8Array(total);let offset=0;
 for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)) as unknown;
 }catch(error){if(error instanceof RequestBodyError)throw error;throw new RequestBodyError(400);}
 finally{reader.releaseLock();}
}
export function bodyError(error:unknown){return error instanceof RequestBodyError?{status:error.status,error:error.message}:{status:400,error:'Invalid request JSON.'};}
