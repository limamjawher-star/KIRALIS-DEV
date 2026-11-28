'use client';

import * as React from 'react';
import { ClipboardCopy, Mail, RefreshCw, ShieldCheck, UserPlus, Users, X } from 'lucide-react';
import type { AgencyRecord,AgencyRole } from '@/lib/agency/types';
import {
 type AgencyTeamMember,type TeamInvitation,type InvitedRole,
 validateInvitationInput,effectiveInvitationStatus,type StaffChange,
} from '@/lib/team/domain';
import { PageHeader } from '@/components/ui/page-header';
import { AlertBanner } from '@/components/ui/alert-banner';

export interface TeamWorkspaceProps {
 agency:AgencyRecord;role:AgencyRole;
 initialMembers:AgencyTeamMember[];
 initialInvitations:TeamInvitation[];
 schemaReady:boolean;limited:boolean;initialError:string|null;now:string;
}
const PANEL='overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_2px_12px_-7px_rgba(15,23,42,.15)] dark:border-slate-800 dark:bg-[#111827]';
const INPUT='min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-950 outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white';
const BADGE='rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold capitalize text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300';

export function TeamWorkspace({agency,role,initialMembers,initialInvitations,
 schemaReady,limited,initialError,now}:TeamWorkspaceProps){
 const owner=role==='owner';
 const [members,setMembers]=React.useState(initialMembers);
 const [invites,setInvites]=React.useState(initialInvitations);
 const [ready,setReady]=React.useState(schemaReady);
 const [limitedNow,setLimitedNow]=React.useState(limited);
 const [email,setEmail]=React.useState('');
 const [invitedRole,setInvitedRole]=React.useState<InvitedRole>('agent');
 const [inviteLink,setInviteLink]=React.useState('');
 const [copyStatus,setCopyStatus]=React.useState('');
 const [busy,setBusy]=React.useState(false);
 const [refreshing,setRefreshing]=React.useState(false);
 const [revoking,setRevoking]=React.useState('');
 const [error,setError]=React.useState(initialError);
 const [notice,setNotice]=React.useState('');
 const [currentNow,setCurrentNow]=React.useState(now);
 const singleFlight=React.useRef(false);
 const refreshRef=React.useRef<AbortController|null>(null);
 const [memberQuery,setMemberQuery]=React.useState('');
 const [memberFilter,setMemberFilter]=React.useState('all');
 const [inviteFilter,setInviteFilter]=React.useState('pending');
 const [changing,setChanging]=React.useState('');
 const [confirmation,setConfirmation]=React.useState<{person:AgencyTeamMember;change:StaffChange}|null>(null);
 React.useEffect(()=>()=>{refreshRef.current?.abort();refreshRef.current=null;},[]);
 const shownMembers=members.filter(m=>(memberFilter==='all'||m.status===memberFilter||m.role===memberFilter)&&[m.full_name,m.email].join(' ').toLowerCase().includes(memberQuery.trim().toLowerCase()));
 const shownInvites=invites.filter(i=>inviteFilter==='all'||effectiveInvitationStatus(i,currentNow)===inviteFilter);
 const awaiting=invites.filter(x=>x.status==='pending'&&new Date(x.expires_at).getTime()>new Date(currentNow).getTime());
 const fmt=(date:string)=> {
   try{return new Intl.DateTimeFormat('en-GB',{
     dateStyle:'medium',timeZone:agency.timezone||'Africa/Tunis',
   }).format(new Date(date));}
   catch{return date;}
 };
 async function refresh(){
   if(!owner)return;
   refreshRef.current?.abort();const controller=new AbortController();refreshRef.current=controller;
   setRefreshing(true);setError(null);
   try {
     const res=await fetch('/api/team/invitations',{cache:'no-store',signal:controller.signal});
     const data=await res.json().catch(()=>null) as {
       ok?:boolean;agencyId?:string;schemaReady?:boolean;
       members?:AgencyTeamMember[];invitations?:TeamInvitation[];limited?:boolean;error?:string;
     }|null;
     if(controller.signal.aborted||refreshRef.current!==controller)return;
     if(!res.ok||!data?.ok||data.agencyId!==agency.id||!Array.isArray(data.members)||!Array.isArray(data.invitations)||data.members.some(m=>m.agency_id!==agency.id)||data.invitations.some(i=>i.agency_id!==agency.id))
       setError(data?.error??'Unable to refresh the team.');
     else{
       setMembers(data.members??[]);setInvites(data.invitations??[]);
       setReady(Boolean(data.schemaReady));setLimitedNow(Boolean(data.limited));
       setCurrentNow(new Date().toISOString());
     }
   }catch{if(!controller.signal.aborted)setError('Connection error. Try again.');}
   finally{if(refreshRef.current===controller){refreshRef.current=null;setRefreshing(false);}}
 }
 async function createInvite(event:React.FormEvent){
   event.preventDefault();
   if(!owner||!ready||singleFlight.current)return;
   const checked=validateInvitationInput({email,role:invitedRole});
   if(!checked.ok){setError(checked.error);return;}
   singleFlight.current=true;setBusy(true);setError(null);setNotice('');
   setInviteLink('');setCopyStatus('');
   try {
     const res=await fetch('/api/team/invitations',{
       method:'POST',headers:{'Content-Type':'application/json','x-expected-agency-id':agency.id},
       body:JSON.stringify({email:checked.email,role:checked.role}),
     });
     const data=await res.json().catch(()=>null) as {
       ok?:boolean;token?:string;agencyId?:string;error?:string;
     }|null;
     if(!res.ok||!data?.ok||!data.token||data.agencyId!==agency.id){
       setError(data?.error??'Unable to invite this person.');
       return;
     }
     const href=new URL('/team/accept',window.location.origin);
     href.searchParams.set('token',data.token);
     setInviteLink(href.toString());
     setEmail('');setNotice('Invitation created. Share the link with the invited staff member.');
     await refresh();
   }catch{setError('Connection error. Please try again.');}
   finally{singleFlight.current=false;setBusy(false);}
 }
 async function copy(){
   if(!inviteLink)return;
   try{
     await navigator.clipboard.writeText(inviteLink);
     setCopyStatus('Copied');
   }catch{setCopyStatus('Select and copy the link below.');}
 }
 async function revoke(id:string){
   if(!owner||singleFlight.current)return;
   singleFlight.current=true;setRevoking(id);setError(null);setNotice('');
   try{
     const res=await fetch('/api/team/invitations/'+encodeURIComponent(id),{
       method:'DELETE',headers:{'x-expected-agency-id':agency.id},
     });
     const data=await res.json().catch(()=>null) as {ok?:boolean;error?:string;agencyId?:string}|null;
     if(!res.ok||!data?.ok||data.agencyId!==agency.id)setError(data?.error??'Could not revoke invitation.');
     else{setInviteLink('');setCopyStatus('');setNotice('Invitation revoked.');await refresh();}
   }catch{setError('Connection error. Try again.');}
   finally{singleFlight.current=false;setRevoking('');}
 }
 async function changeMember(){
   if(!owner||!confirmation||singleFlight.current)return;
   const {person,change}=confirmation;singleFlight.current=true;setChanging(person.membership_id);setError(null);setNotice('');
   try{const response=await fetch('/api/team/members/'+encodeURIComponent(person.membership_id),{method:'PATCH',headers:{'Content-Type':'application/json','x-expected-agency-id':agency.id},body:JSON.stringify(change)});
   const data=await response.json().catch(()=>null) as {ok?:boolean;agencyId?:string;membership?:{id:string;agency_id:string;role:InvitedRole;status:'active'|'suspended'};error?:string}|null;
   if(!response.ok||!data?.ok||data.agencyId!==agency.id||data.membership?.id!==person.membership_id||data.membership.agency_id!==agency.id||data.membership.role!==change.role||data.membership.status!==change.status){setError(data?.error||'Access change not confirmed. Refresh before retrying.');setConfirmation(null);return;}
   setMembers(old=>old.map(m=>m.membership_id===person.membership_id?{...m,role:change.role,status:change.status}:m));setNotice('Staff access updated.');setConfirmation(null);await refresh();
   }catch{setError('Access change not confirmed. Refresh before retrying.');setConfirmation(null);}finally{singleFlight.current=false;setChanging('');}
 }
 const mutationBusy=busy||Boolean(revoking)||Boolean(changing)||refreshing;
 return (
   <div className="min-w-0 space-y-5 pb-8">
     <PageHeader title="Team"
       description="Agency staff and access permissions."
       meta={agency.name}
       action={owner?<button type="button" onClick={refresh} disabled={refreshing}
         className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white">
         <RefreshCw className={`h-4 w-4 ${refreshing?'animate-spin':''}`}/>Refresh
       </button>:null}/>
     {error?<AlertBanner variant="error">{error}</AlertBanner>:null}
     {notice?<AlertBanner variant="success">{notice}</AlertBanner>:null}
     {confirmation?<section role="region" aria-label="Confirm staff access change" className="rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"><h2 className="text-sm font-semibold">Confirm access change</h2><p className="mt-2 break-words text-sm">{confirmation.person.email}: {confirmation.change.expectedRole} / {confirmation.change.expectedStatus} → {confirmation.change.role} / {confirmation.change.status}. This changes agency access, not their global account.</p><div className="mt-3 flex gap-2"><button type="button" disabled={mutationBusy} onClick={changeMember} className="rounded-md bg-indigo-700 px-4 py-2 text-sm text-white disabled:opacity-40">{changing?'Saving…':'Confirm change'}</button><button type="button" disabled={Boolean(changing)} onClick={()=>setConfirmation(null)} className="rounded-md border px-4 py-2 text-sm">Cancel</button></div></section>:null}
     {!owner?<div className={`${PANEL} flex items-start gap-3 p-5`}>
       <ShieldCheck className="h-5 w-5 shrink-0 text-indigo-600"/>
       <div><p className="text-sm font-semibold text-slate-900 dark:text-white">Agency access</p>
         <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
           Your role is <strong className="capitalize">{role}</strong>. The agency owner manages staff invitations and roles.
         </p></div>
     </div>:<>
       {!ready?<AlertBanner variant="warning">
         Team invitations are not yet enabled for this agency. Your existing staff access is unchanged.
       </AlertBanner>:null}
       {limitedNow?<AlertBanner variant="warning">Invitation history is incomplete (up to 100 loaded). Counts reflect loaded invitations only.</AlertBanner>:null}
       <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
         <section className={PANEL}>
           <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
             <div><h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">Staff members</h2>
               <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">People with access to this agency</p></div>
             <span className={BADGE}>{error||!ready?'—':members.length+' loaded members'}</span>
           </div>
           <div className="flex flex-wrap gap-2 border-b border-slate-200 p-3 dark:border-slate-800"><input type="search" aria-label="Search staff" placeholder="Name or email" className={INPUT+' flex-1'} value={memberQuery} onChange={e=>setMemberQuery(e.target.value)}/><select aria-label="Filter staff" className={INPUT+' sm:w-auto'} value={memberFilter} onChange={e=>setMemberFilter(e.target.value)}>{['all','owner','manager','agent','active','suspended','invited'].map(s=><option key={s} value={s}>{s}</option>)}</select></div>
           {shownMembers.length===0?<div className="p-8 text-center text-sm text-slate-500">
             {error||!ready?'Staff directory unavailable.':'No matching staff records.'}
           </div>:<div className="divide-y divide-slate-100 dark:divide-slate-800">
             {shownMembers.map(person=><div key={person.membership_id}
               className="flex flex-wrap items-center gap-3 px-5 py-4">
               <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                 aria-hidden="true">{(person.full_name||person.email).charAt(0).toUpperCase()}</span>
               <div className="min-w-0 flex-1">
                 <p className="truncate text-sm font-semibold text-slate-950 dark:text-white">
                   {person.full_name||person.email}
                 </p>
                 <p className="truncate text-xs text-slate-500 dark:text-slate-400">{person.email}</p>
               </div>
               <span className={BADGE}>{person.role}</span><span className="text-xs capitalize text-slate-500">{person.status}</span>
               {person.role!=='owner'&&(person.status==='active'||person.status==='suspended')?<div className="flex w-full flex-wrap gap-2 sm:w-auto">{person.status==='active'?<button type="button" disabled={!ready||mutationBusy||Boolean(error)} className="rounded-md border px-3 py-2 text-xs disabled:opacity-40" onClick={()=>setConfirmation({person,change:{expectedRole:person.role as InvitedRole,expectedStatus:'active',role:person.role==='manager'?'agent':'manager',status:'active'}})}>Change to {person.role==='manager'?'Agent':'Manager'}</button>:null}<button type="button" disabled={!ready||mutationBusy||Boolean(error)} className="rounded-md border px-3 py-2 text-xs disabled:opacity-40" onClick={()=>setConfirmation({person,change:{expectedRole:person.role as InvitedRole,expectedStatus:person.status as 'active'|'suspended',role:person.role as InvitedRole,status:person.status==='active'?'suspended':'active'}})}>{person.status==='active'?'Suspend':'Reactivate'}</button></div>:null}
             </div>)}
           </div>}
         </section>
         <section className={PANEL}>
           <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
             <UserPlus className="h-4 w-4 text-indigo-600 dark:text-indigo-300"/>
             <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">Invite staff</h2>
           </div>
           <form onSubmit={createInvite} className="space-y-4 p-5">
             <div>
               <label htmlFor="team-email" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Work email</label>
               <input id="team-email" required type="email" autoComplete="off"
                 value={email} onChange={e=>setEmail(e.target.value)}
                 disabled={!ready||mutationBusy} placeholder="person@agency.com" className={INPUT}/>
             </div>
             <div>
               <label htmlFor="team-role" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Access level</label>
               <select id="team-role" value={invitedRole}
                 onChange={e=>setInvitedRole(e.target.value as InvitedRole)}
                 disabled={!ready||mutationBusy} className={INPUT}>
                 <option value="agent">Agent — daily operations</option>
                 <option value="manager">Manager — operational management</option>
               </select>
             </div>
             <button type="submit" disabled={!ready||mutationBusy}
               className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white hover:bg-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:opacity-40">
               {busy?'Creating invitation…':<><Mail className="h-4 w-4"/>Create invitation link</>}
             </button>
             <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
               Links expire after 7 days. Staff must register with the invited email address and verify it.
               KIRALIS does not send invitation emails automatically.
             </p>
             {inviteLink?<div className="space-y-2 rounded-md border border-indigo-200 bg-indigo-50 p-3 dark:border-indigo-900 dark:bg-indigo-950/30">
               <label htmlFor="team-invite-link" className="block text-xs font-bold text-indigo-900 dark:text-indigo-200">Share this private link once</label>
               <input id="team-invite-link" value={inviteLink} readOnly
                 onClick={e=>e.currentTarget.select()} className={INPUT}/>
               <button type="button" onClick={copy}
                 className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white">
                 <ClipboardCopy className="h-4 w-4"/>Copy link
               </button>
               {copyStatus?<p role="status" className="text-[11px] text-indigo-800 dark:text-indigo-200">{copyStatus}</p>:null}
               <p className="text-[11px] text-indigo-800 dark:text-indigo-200">You cannot retrieve the link later. If lost, revoke it and create a new invitation.</p>
             </div>:null}
           </form>
         </section>
       </div>
       <section className={PANEL}>
         <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
           <div><h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">Invitation history</h2>
             <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Awaiting email verification and acceptance</p></div>
           <span className={BADGE}>{ready&&!error?awaiting.length+' loaded pending':'—'}</span>
         </div>
         <div className="border-b border-slate-200 p-3 dark:border-slate-800"><select aria-label="Invitation status" className={INPUT} value={inviteFilter} onChange={e=>setInviteFilter(e.target.value)}>{['pending','accepted','revoked','expired','all'].map(s=><option value={s} key={s}>{s}</option>)}</select></div>
         {shownInvites.length===0?<div className="p-7 text-center text-xs text-slate-500 dark:text-slate-400">
           {error||!ready?'Invitation records unavailable.':'No matching invitations.'}
         </div>:<div className="divide-y divide-slate-100 dark:divide-slate-800">
           {shownInvites.map(invite=><div key={invite.id}
             className="flex flex-wrap items-center gap-3 px-5 py-3.5">
             <Users className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true"/>
             <div className="min-w-0 flex-1">
               <p className="truncate text-sm font-semibold text-slate-950 dark:text-white">{invite.invited_email}</p>
               <p className="text-xs text-slate-500 dark:text-slate-400">
                 <span className="capitalize">{invite.invited_role} · {effectiveInvitationStatus(invite,currentNow)}</span> · Expires {fmt(invite.expires_at)}
               </p>
             </div>
             {invite.status==='pending'?<button type="button" disabled={mutationBusy} onClick={()=>revoke(invite.id)}
               className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-rose-200 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50 focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-40 dark:border-rose-900 dark:text-rose-300">
               <X className="h-3.5 w-3.5"/>{revoking===invite.id?'Revoking…':'Revoke'}
             </button>:null}
           </div>)}
         </div>}
       </section>
     </>}
   </div>
 );
}
