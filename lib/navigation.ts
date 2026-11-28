export type NavGroupId = 'overview' | 'operations' | 'finance' | 'platform';

export type ModuleKey =
  | 'dashboard'
  | 'vehicles'
  | 'customers'
  | 'reservations'
  | 'calendar'
  | 'contracts'
  | 'payments'
  | 'maintenance'
  | 'reports'
  | 'assistant'
  | 'settings'
  | 'team';

export type NavIconName =
  | 'LayoutDashboard'
  | 'Car'
  | 'Users'
  | 'CalendarCheck2'
  | 'CalendarRange'
  | 'FileText'
  | 'CreditCard'
  | 'Wrench'
  | 'BarChart3'
  | 'Sparkles'
  | 'Settings';

export interface NavItemConfig {
  key: ModuleKey;
  href: string;
  group: NavGroupId;
  icon: NavIconName;
  plannedPhase: string;
}

export const NAV_GROUP_ORDER: readonly NavGroupId[] = [
  'overview',
  'operations',
  'finance',
  'platform',
];

// Keep navigation limited to real, useful staff workflows.
// External payment recording and read-only agency assistant are active.
export const NAV_ITEMS: readonly NavItemConfig[] = [
  { key: 'dashboard', href: '/', group: 'overview', icon: 'LayoutDashboard', plannedPhase: 'Active' },
  { key: 'reservations', href: '/reservations', group: 'operations', icon: 'CalendarCheck2', plannedPhase: 'Active' },
  { key: 'calendar', href: '/calendar', group: 'operations', icon: 'CalendarRange', plannedPhase: 'Active' },
  { key: 'vehicles', href: '/vehicles', group: 'operations', icon: 'Car', plannedPhase: 'Active' },
  { key: 'customers', href: '/customers', group: 'operations', icon: 'Users', plannedPhase: 'Active' },
  { key: 'maintenance', href: '/maintenance', group: 'operations', icon: 'Wrench', plannedPhase: 'Active' },
  { key: 'contracts', href: '/contracts', group: 'operations', icon: 'FileText', plannedPhase: 'Active' },
  { key: 'payments', href: '/payments', group: 'finance', icon: 'CreditCard', plannedPhase: 'Active' },
  { key: 'reports', href: '/reports', group: 'finance', icon: 'BarChart3', plannedPhase: 'Active' },
  { key: 'assistant', href: '/assistant', group: 'platform', icon: 'Sparkles', plannedPhase: 'Active' },
  { key: 'team', href: '/team', group: 'platform', icon: 'Users', plannedPhase: 'Active' },
  { key: 'settings', href: '/settings', group: 'platform', icon: 'Settings', plannedPhase: 'Active' },
] as const;

export function getNavItemByPathname(pathname: string): NavItemConfig {
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const exact = NAV_ITEMS.find((item) => item.href === normalized);
  if (exact) return exact;

  const prefix = NAV_ITEMS.find(
    (item) => item.href !== '/' && normalized.startsWith(`${item.href}/`)
  );
  return prefix ?? NAV_ITEMS[0];
}

export function getNavItemsByGroup(group: NavGroupId): NavItemConfig[] {
  return NAV_ITEMS.filter((item) => item.group === group);
}
