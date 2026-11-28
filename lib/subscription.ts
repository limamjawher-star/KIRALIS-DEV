/** Commercial offer only; not an entitlement, invoice or automatic billing record. */
export const KIRALIS_OFFER = {
  currency: 'TND',
  monthly: 49,
  annual: 490,
  trialMonths: 1,
} as const;
export const annualSavings = KIRALIS_OFFER.monthly * 12 - KIRALIS_OFFER.annual;
export const annualDiscount = Math.round(annualSavings / (KIRALIS_OFFER.monthly * 12) * 100);
export const annualMonthlyEquivalent = (KIRALIS_OFFER.annual / 12).toFixed(2);
export const trialLabel = 'First month free';
export const offerFeatures = [
  'Fleet, vehicle documents and seasonal rates',
  'Reservations and dispatch calendar',
  'Customers and authorized drivers',
  'Contract preparation and handover records',
  'Internal payments, expenses and maintenance',
  'Operational reports and staff access',
  'Read-only operations assistant',
] as const;
