import {FinancialSummary} from '@/components/operations/financial-summary';
import type { Metadata } from 'next';
import { ReportsView } from '@/components/modules/reports-view';
import { requireActiveAgencyContext } from '@/lib/agency/server';
import { listAgencyReportBookings,listReportFleet,listReportFinance } from '@/lib/reports/server';
import { canManageFinance } from '@/lib/finance/domain';
import { getTodayIsoDateInTimeZone } from '@/lib/vehicles/compliance';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Reports — KIRALIS' };
export default async function ReportsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const { activeAgency,activeMembership } = await requireActiveAgencyContext();
  const financialAccess=canManageFinance(activeMembership.role)&&activeAgency.currency_code==='TND';
  const [report,fleet,financial]=await Promise.all([
    listAgencyReportBookings(activeAgency.id),listReportFleet(activeAgency.id),
    financialAccess?listReportFinance(activeAgency.id):Promise.resolve(null),
  ]);
  const params=await searchParams;
  return <div className="space-y-6">{financialAccess?<FinancialSummary agencyId={activeAgency.id} today={getTodayIsoDateInTimeZone(activeAgency.timezone)} params={params}/>:null}<ReportsView key={activeAgency.id+':'+activeMembership.role} agency={activeAgency}
    bookings={report.bookings} vehicles={fleet.vehicles} partial={report.limited||fleet.limited}
    initialError={report.error||fleet.error} financial={financial}
    today={getTodayIsoDateInTimeZone(activeAgency.timezone)}/></div>;
}
