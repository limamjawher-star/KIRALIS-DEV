import type { SupportedLocale } from '@/lib/currency';
import type { DashboardMetric } from './analytics';
import type { ReservationStatus } from '@/lib/supabase/database.types';
import type { VehicleStatus } from '@/lib/vehicles/types';

export interface CommandCenterCopy {
  heading: string; subtitle: string; workspace: string; period: string;
  liveFromDb: string; incomplete: string; missing: string;
  fleet: string; customers: string; bookings: string; bookedValue: string;
  activeRentals: string; bookedDays: string; periodCompare: string;
  compareOn: string; compareOff: string; previous: string; current: string;
  chartHeading: string; chartSub: string;
  pipeline: string; pipelineSub: string;
  heat: string; heatSub: string; less: string; more: string;
  fleetStatus: string; fleetStatusSub: string;
  upcoming: string; upcomingSub: string; noUpcoming: string;
  performance: string; performanceSub: string;
  noVehicles: string; focusAll: string; filterActive: string;
  vehicle: string; status: string; reset: string;
  noPrevious: string; noBookings: string; bookingsInfo: string;
  valueInfo: string; moneyLimited: string;
  openBookings: string; openFleet: string; openCalendar: string; openReports: string;
  showAll: string; top: string;
  statuses: Record<ReservationStatus, string>;
  fleetStatuses: Record<VehicleStatus, string>;
  metricLabels: Record<DashboardMetric, string>;
}

const en: CommandCenterCopy = {
  heading: 'Overview', subtitle: 'Your rental operations, clearly presented from real agency records.',
  workspace: 'Agency workspace', period: 'Period', liveFromDb: 'Real Supabase records',
  incomplete: 'History capped at the latest 5,000 bookings; some metrics may be incomplete.',
  missing: 'Some source data is unavailable. These metrics may be incomplete.',
  fleet: 'Vehicles', customers: 'Customers', bookings: 'Bookings',
  bookedValue: 'Booked value', activeRentals: 'Active rentals', bookedDays: 'Booked days',
  periodCompare: 'vs previous period', compareOn: 'Compare', compareOff: 'Hide comparison',
  previous: 'Previous', current: 'Current', chartHeading: 'Booking trends',
  chartSub: 'Based on agency-local pickup dates · real records',
  pipeline: 'Reservation statuses', pipelineSub: 'Current period distribution',
  heat: 'Pickup activity', heatSub: 'Past 182 days · booked pickups per day',
  less: 'Less', more: 'More', fleetStatus: 'Fleet availability',
  fleetStatusSub: 'Recorded vehicle inventory statuses',
  upcoming: 'Upcoming pickups', upcomingSub: 'Future pending or confirmed bookings',
  noUpcoming: 'No upcoming pickups on record.',
  performance: 'Performance by vehicle', performanceSub: 'Select any vehicle to filter dashboard analytics',
  noVehicles: 'No vehicles registered for this agency.', focusAll: 'All vehicles',
  filterActive: 'Filter active', vehicle: 'Vehicle', status: 'Status', reset: 'Clear',
  noPrevious: 'No comparable earlier activity', noBookings: 'No bookings in this period.',
  bookingsInfo: 'Non-cancelled reservations with pickup dates in this period.',
  valueInfo: 'Committed booking amounts only; this is not collected revenue.',
  moneyLimited: 'Consolidated booked values are supported for TND agencies only.',
  openBookings: 'Reservations', openFleet: 'Fleet', openCalendar: 'Calendar',
  openReports: 'Reports', showAll: 'Show all', top: 'Ranking',
  statuses: { draft: 'Draft', pending: 'Pending', confirmed: 'Confirmed', active: 'Active', completed: 'Completed', cancelled: 'Cancelled' },
  fleetStatuses: { available: 'Available', rented: 'Rented', maintenance: 'Maintenance', retired: 'Retired' },
  metricLabels: { bookings: 'Reservations', bookedValue: 'Booked value', rentalDays: 'Booked rental days' },
};
const LOCALES: Record<SupportedLocale, CommandCenterCopy> = { fr: en, en, ar: en };
export function getCommandCenterCopy(_locale: SupportedLocale): CommandCenterCopy { return en; }
