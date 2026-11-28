import type {Metadata} from 'next';
import {requireActiveAgencyContext} from '@/lib/agency/server';
import {canManageFinance} from '@/lib/finance/domain';
import {getTodayIsoDateInTimeZone} from '@/lib/vehicles/compliance';
import {FinancialSummary} from '@/components/operations/financial-summary';
import {OperationalReport} from '@/components/reports/operational-report';
import {parseReportQuery} from '@/lib/reports/pagination';
import {loadOperationalReport} from '@/lib/reports/pagination-server';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Reports — KIRALIS'};
export default async function ReportsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {activeAgency,activeMembership}=await requireActiveAgencyContext();
 const today=getTodayIsoDateInTimeZone(activeAgency.timezone),params=await searchParams;
 const query=parseReportQuery(params,today),data=await loadOperationalReport(activeAgency.id,query);
 const financialAccess=canManageFinance(activeMembership.role)&&activeAgency.currency_code==='TND';
 return <div className="space-y-6"><OperationalReport agency={activeAgency} query={query} data={data}/>{financialAccess?<FinancialSummary agencyId={activeAgency.id} today={today} params={params}/>:null}</div>;
}
