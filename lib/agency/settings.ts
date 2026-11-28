export interface AgencyProfileInput {
  name: string;
  legalName: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  address: string | null;
}

export type AgencyProfileValidation =
  | { ok: true; data: AgencyProfileInput }
  | { ok: false; error: string };

const FIELDS = ['name','legalName','email','phone','city','address'] as const;
function parseOptional(value:unknown, label:string, limit:number):string|null|false {
  if(typeof value!=='string') return false;
  const trimmed=value.trim();
  if(trimmed.length>limit) return false;
  return trimmed||null;
}
export function validateAgencyProfile(raw:unknown):AgencyProfileValidation {
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return{
    ok:false,error:'Enter a valid agency profile.',
  };
  const v=raw as Record<string,unknown>;
  if(Object.keys(v).length!==FIELDS.length||
     Object.keys(v).some(key=>!FIELDS.includes(key as typeof FIELDS[number])))return{
    ok:false,error:'Unexpected or missing profile fields.',
  };
  if(typeof v.name!=='string'||v.name.trim().length<2||v.name.trim().length>120)
    return {ok:false,error:'Agency name must contain 2 to 120 characters.'};
  const legalName=parseOptional(v.legalName,'Legal name',160);
  const email=parseOptional(v.email,'Email',254);
  const phone=parseOptional(v.phone,'Phone',40);
  const city=parseOptional(v.city,'City',100);
  const address=parseOptional(v.address,'Address',260);
  if([legalName,email,phone,city,address].some(x=>x===false))
    return {ok:false,error:'One or more contact fields are invalid or too long.'};
  if(email!==null && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email as string))
    return {ok:false,error:'Enter a valid contact email address.'};
  return {ok:true,data:{
    name:v.name.trim(),legalName:legalName as string|null,
    email:email as string|null,phone:phone as string|null,
    city:city as string|null,address:address as string|null,
  }};
}
