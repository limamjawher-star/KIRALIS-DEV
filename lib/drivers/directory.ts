import type { DriverEligibilityPrecheckStatus, DriverVerificationStatus } from './types';

export type DriverDirectoryFilter = 'all' | 'active' | 'inactive' | 'blocked' | 'attention' | 'verified';

type DirectoryDriver = { full_name: string; is_active: boolean; verification_status: DriverVerificationStatus; eligibility: { status: DriverEligibilityPrecheckStatus } };

/** Filter authorized driver records already scoped by the server. Never inspect verification notes. */
export function filterDriverDirectory<T extends DirectoryDriver>(drivers: readonly T[], filter: DriverDirectoryFilter, search: string): T[] {
  const normalize = (value: string) => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();
  const terms = normalize(search).split(/\s+/).filter(Boolean);
  return drivers.filter(driver => {
    if (!terms.every(term => normalize(driver.full_name).includes(term))) return false;
    switch (filter) {
      case 'active': return driver.is_active;
      case 'inactive': return !driver.is_active;
      case 'blocked': return driver.eligibility.status === 'blocked';
      case 'attention': return driver.eligibility.status === 'attention_required';
      case 'verified': return driver.verification_status === 'verified';
      default: return true;
    }
  });
}
