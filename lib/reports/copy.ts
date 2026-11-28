import type { SupportedLocale } from '@/lib/currency';
import type { BookingReportStatus } from './analytics';

export interface OperationalReportCopy {
  title: string;
  description: string;
  explanation: string;
  partialWarning: string;
  errorPrefix: string;
  bookedValue: string;
  bookedValueInfo: string;
  bookings: string;
  committed: string;
  bookedDays: string;
  avgDays: string;
  fleetSize: string;
  periodByPickup: string;
  recentBookings: string;
  statusMix: string;
  noBookings: string;
  openBookings: string;
  status: Record<BookingReportStatus, string>;
  daySuffix: (value: number) => string;
}

const en: OperationalReportCopy = {
  title: 'Operational reports',
  description: 'A factual overview of booking and fleet activity.',
  explanation: 'Periods use pickup dates in your agency timezone. Only confirmed, active and completed bookings contribute to booked value and rental days.',
  partialWarning: 'Report records are incomplete. Aggregates and exports are unavailable until the complete dataset can be loaded.',
  errorPrefix: 'Unable to load all report data.',
  bookedValue: 'Booked value',
  bookedValueInfo: 'This is not cash collected and excludes deposits.',
  bookings: 'Bookings',
  committed: 'Confirmed or fulfilled bookings',
  bookedDays: 'Booked rental days',
  avgDays: 'Average length',
  fleetSize: 'Active fleet',
  periodByPickup: 'By pickup date',
  recentBookings: 'Recent bookings this period',
  statusMix: 'Booking status breakdown',
  noBookings: 'No bookings in this period',
  openBookings: 'Open reservations',
  status: { draft: 'Draft', pending: 'Pending', confirmed: 'Confirmed', active: 'Active', completed: 'Completed', cancelled: 'Cancelled' },
  daySuffix: n => `${n.toLocaleString('en-GB')} d`,
};
const LOCALES: Record<SupportedLocale, OperationalReportCopy> = { fr: en, en, ar: en };
export function getOperationalReportCopy(_locale: SupportedLocale): OperationalReportCopy { return en; }
