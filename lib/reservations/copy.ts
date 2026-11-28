import type { SupportedLocale } from '@/lib/currency';
import type { ReservationStatus } from '@/lib/supabase/database.types';

export interface ReservationCopy {
  title: string; description: string; refresh: string; newBooking: string;
  search: string; all: string; filters: string; empty: string; emptyHint: string;
  reference: string; vehicle: string; customer: string; status: string;
  pickup: string; return: string; total: string; deposit: string;
  noVehicle: string; noCustomer: string; noResults: string; createDisabled: string;
  count: (n: number) => string; pending: string; ongoing: string; upcoming: string;
  formTitle: string; formSubtitle: string; pickupPlace: string; returnPlace: string;
  notes: string; quote: string; calculating: string; quoteSuccess: string;
  create: string; creating: string; close: string; cancel: string;
  days: (n: number) => string; taxNotice: string; pendingNotice: string;
  quoteFirst: string; fromNow: string; loading: string; statusUpdating: string;
  createSuccess: string; statusSuccess: string; actionError: string;
  statuses: Record<ReservationStatus, string>;
  actions: Partial<Record<ReservationStatus, string>>;
  noRates: string;
}
const EN: ReservationCopy = {
  title: 'Reservations', description: 'Manage bookings, check availability, and track vehicle pickups and returns.',
  refresh: 'Refresh', newBooking: 'New reservation', search: 'Search reference or customer',
  all: 'All', filters: 'Status', empty: 'No reservations yet', emptyHint: 'Create your first booking to start organizing rentals.',
  reference: 'Reference', vehicle: 'Vehicle', customer: 'Customer', status: 'Status',
  pickup: 'Pickup', return: 'Return', total: 'Total TND', deposit: 'Deposit',
  noVehicle: 'Add an eligible vehicle before booking.', noCustomer: 'Add a customer before booking.',
  noResults: 'No reservations match your search.', createDisabled: 'Vehicle and customer required',
  count: n => `${n} reservation${n !== 1 ? 's' : ''}`, pending: 'Pending', ongoing: 'Active', upcoming: 'Confirmed',
  formTitle: 'New reservation', formSubtitle: 'Server-calculated rates · agency timezone',
  pickupPlace: 'Pickup location (optional)', returnPlace: 'Return location (optional)', notes: 'Internal notes (optional)',
  quote: 'Check and calculate', calculating: 'Calculating...', quoteSuccess: 'Availability checked',
  create: 'Create pending booking', creating: 'Saving...', close: 'Close', cancel: 'Cancel',
  days: n => `${n} day${n !== 1 ? 's' : ''}`, taxNotice: 'Subtotal excludes taxes and discounts; the deposit is shown separately.',
  pendingNotice: 'The booking remains pending. Confirmation rechecks vehicle conflicts.',
  quoteFirst: 'Check the price before creating the reservation.', fromNow: 'Agency-local date and time', loading: 'Loading...',
  statusUpdating: 'Updating...', createSuccess: 'Pending reservation created.',
  statusSuccess: 'Reservation status updated.', actionError: 'Unable to complete this action. Retry.',
  statuses: { draft: 'Draft', pending: 'Pending', confirmed: 'Confirmed', active: 'Active', completed: 'Completed', cancelled: 'Cancelled' },
  actions: { pending: 'Submit', confirmed: 'Confirm', cancelled: 'Cancel', active: 'Pickup', completed: 'Return' },
  noRates: 'Rates unavailable',
};
const BY_LOCALE: Record<SupportedLocale, ReservationCopy> = { fr: EN, en: EN, ar: EN };
export function getReservationCopy(_locale: SupportedLocale): ReservationCopy { return EN; }
