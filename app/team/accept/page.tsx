import type { Metadata } from 'next';
import { notFound,redirect } from 'next/navigation';
import { getAuthenticatedUser } from '@/lib/supabase/server';
import { hashInvitationToken } from '@/lib/team/tokens';
import { AcceptTeamInvitation } from '@/components/modules/accept-team-invitation';

export const dynamic='force-dynamic';
export const metadata:Metadata={
  title:'Accept staff invitation — KIRALIS',
  robots:{index:false,follow:false},
};

export default async function AcceptInvitationPage({
  searchParams,
}:{searchParams:Promise<{token?:string}>}){
  const {token}=await searchParams;
  if(typeof token!=='string'||!hashInvitationToken(token))notFound();
  const auth=await getAuthenticatedUser();
  if(!auth.user){
    const next='/team/accept?token='+encodeURIComponent(token);
    redirect('/login?next='+encodeURIComponent(next));
  }
  return <AcceptTeamInvitation token={token} email={auth.user.email??'Signed-in account'}/>;
}
