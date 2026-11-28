export type TeamRole = 'owner'|'manager'|'agent';
export type InvitedRole = 'manager'|'agent';
export type InvitationStatus = 'pending'|'accepted'|'revoked'|'expired';

export type AgencyTeamMember={
  membership_id:string;
  agency_id:string;
  user_id:string;
  role:TeamRole;
  status:'active'|'invited'|'suspended';
  email:string;
  full_name:string|null;
  created_at:string;
};
export type TeamInvitation={
  id:string;agency_id:string;invited_email:string;
  invited_role:InvitedRole;status:InvitationStatus;
  invited_by:string|null;accepted_by:string|null;
  expires_at:string;accepted_at:string|null;revoked_at:string|null;
  created_at:string;updated_at:string;
};
export type TeamData={
  members:AgencyTeamMember[];
  invitations:TeamInvitation[];
  schemaReady:boolean;
  limited:boolean;
  error:string|null;
};

export const TEAM_INVITATION_COLUMNS=
  'id,agency_id,invited_email,invited_role,status,invited_by,accepted_by,'+
  'expires_at,accepted_at,revoked_at,created_at,updated_at';
export function isTeamSchemaMissing(error:{code?:string;message?:string}|null):boolean {
  if(!error)return false;
  return error.code==='42P01'||error.code==='PGRST202'||error.code==='PGRST205'||
    /could not find (the table|the function).*agency_(invitations|members)/i.test(error.message??'');
}

export function validateInvitationInput(raw:unknown):
  {ok:true;email:string;role:InvitedRole}|{ok:false;error:string}{
  if(!raw||typeof raw!=='object'||Array.isArray(raw))
    return {ok:false,error:'Enter an email and staff role.'};
  const data=raw as Record<string,unknown>;
  if(Object.keys(data).length!==2||
     Object.keys(data).some(key=>!['email','role'].includes(key)))
    return {ok:false,error:'Unexpected invitation fields.'};
  if(typeof data.email!=='string'||data.email.length>254||
     !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email.trim()))
    return {ok:false,error:'Enter a valid staff email address.'};
  if(data.role!=='manager'&&data.role!=='agent')
    return {ok:false,error:'Select Manager or Agent.'};
  return {ok:true,email:data.email.trim().toLowerCase(),role:data.role};
}

export type StaffStatus='active'|'suspended';
export type StaffChange={expectedRole:InvitedRole;expectedStatus:StaffStatus;role:InvitedRole;status:StaffStatus};
export function validateStaffChange(raw:unknown):StaffChange|null {
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const x=raw as Record<string,unknown>;
 if(Object.keys(x).length!==4||Object.keys(x).some(k=>!['expectedRole','expectedStatus','role','status'].includes(k)))return null;
 if(![x.expectedRole,x.role].every(v=>v==='manager'||v==='agent')||![x.expectedStatus,x.status].every(v=>v==='active'||v==='suspended'))return null;
 if(x.expectedRole===x.role&&x.expectedStatus===x.status)return null;
 // A single action changes either role or access, never both.
 if(x.expectedRole!==x.role&&x.expectedStatus!==x.status)return null;
 return x as StaffChange;
}
export function effectiveInvitationStatus(invite:TeamInvitation,now:string):InvitationStatus {
 return invite.status==='pending'&&Date.parse(invite.expires_at)<=Date.parse(now)?'expired':invite.status;
}
