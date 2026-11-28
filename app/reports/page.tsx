import type { Metadata } from 'next';
import { ReportsView } from '@/components/modules/reports-view';
import { requireActiveAgencyContext } from '@/lib/agency/server';
import { listAgencyReportBookings,listReportFleet,listReportFinance } from '@/lib/reports/server';
import { canManageFinance } from '@/lib/finance/domain';
import { getTodayIsoDateInTimeZone } from '@/lib/vehicles/compliance';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Reports — KIRALIS' };
export default async function ReportsPage() {
  const { activeAgency,activeMembership } = await requireActiveAgencyContext();
  const financialAccess=canManageFinance(activeMembership.role)&&activeAgency.currency_code==='TND';
  const [report,fleet,financial]=await Promise.all([
    listAgencyReportBookings(activeAgency.id),listReportFleet(activeAgency.id),
    financialAccess?listReportFinance(activeAgency.id):Promise.resolve(null),
  ]);
  return <ReportsView key={activeAgency.id+':'+activeMembership.role} agency={activeAgency}
    bookings={report.bookings} vehicles={fleet.vehicles} partial={report.limited||fleet.limited}
    initialError={report.error||fleet.error} financial={financial}
    today={getTodayIsoDateInTimeZone(activeAgency.timezone)}/>;
}
