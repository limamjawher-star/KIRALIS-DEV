
import { requireActiveAgencyContext } from '@/lib/agency/server';
import { loadFinance } from '@/lib/finance/server';
import { canManageFinance } from '@/lib/finance/domain';
import { parseFinanceQuery } from '@/lib/finance/pagination';
import { FinanceWorkspace } from '@/components/finance/finance-workspace';
export const dynamic='force-dynamic';
export const metadata={title:'Payments — KIRALIS'};
export default async function PaymentsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {activeAgency,activeMembership}=await requireActiveAgencyContext();
 if(!canManageFinance(activeMembership.role))return <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><h1 className="text-xl font-semibold">Payments</h1><p className="mt-2 text-sm">Only owners and managers can access financial records.</p></div>;
 if(activeAgency.currency_code!=='TND')return <p>Financial recording currently supports TND agencies only.</p>;
 const query=parseFinanceQuery(await searchParams);
 const data=await loadFinance(activeAgency.id,query);
 return <FinanceWorkspace key={activeAgency.id+':'+activeMembership.role+':'+JSON.stringify(query)} agencyId={activeAgency.id} query={query} {...data}/>;
}
