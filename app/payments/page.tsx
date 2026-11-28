
import { requireActiveAgencyContext } from '@/lib/agency/server';
import { loadFinance } from '@/lib/finance/server';
import { canManageFinance } from '@/lib/finance/domain';
import { FinanceWorkspace } from '@/components/finance/finance-workspace';
export const dynamic='force-dynamic';
export const metadata={title:'Payments — KIRALIS'};
export default async function PaymentsPage(){
 const {activeAgency,activeMembership}=await requireActiveAgencyContext();
 if(!canManageFinance(activeMembership.role))return <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><h1 className="text-xl font-semibold">Payments</h1><p className="mt-2 text-sm">Only owners and managers can access financial records.</p></div>;
 if(activeAgency.currency_code!=='TND')return <p>Financial recording currently supports TND agencies only.</p>;
 const data=await loadFinance(activeAgency.id);
 return <FinanceWorkspace key={activeAgency.id+':'+activeMembership.role} agencyId={activeAgency.id} {...data}/>;
}
