'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { isOnboardingPath, type AgencySummary } from '@/lib/agency/types';
import { isPublicAuthPath } from '@/lib/auth/validation';
import type { SupabasePublicEnv } from '@/lib/supabase/env';
import { MobileBottomNav } from './mobile-bottom-nav';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';
import Link from 'next/link';
import {renewalMessage,type CommercialAccess} from '@/lib/saas/domain';

export interface AppShellProps {
  children: React.ReactNode;
  userEmail?: string | null;
  supabasePublicEnv?: SupabasePublicEnv | null;
  activeAgency?: AgencySummary | null;
  agencies?: AgencySummary[];
  commercialAccess?:CommercialAccess|null;
}

export function AppShell({
  children,
  userEmail = null,
  supabasePublicEnv = null,
  activeAgency = null,
  agencies = [],
  commercialAccess=null,
}: AppShellProps) {
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isStandaloneShell =
    isPublicAuthPath(pathname) || isOnboardingPath(pathname) || pathname === '/team/accept' || pathname === '/platform-admin';

  useEffect(() => {
    const id = requestAnimationFrame(() => setMobileMenuOpen(false));
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  if (isStandaloneShell) {
    return <>{children}</>;
  }

  return (
    <div className="kiralis-shell flex min-h-screen bg-[var(--kiralis-canvas)] text-slate-950 dark:text-slate-100">
      <a href="#main-content" className="sr-only z-[70] rounded-md bg-white px-4 py-3 font-semibold text-indigo-700 focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:ring-2 focus:ring-indigo-600 dark:bg-slate-900 dark:text-indigo-300">Skip to main content</a>
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="kiralis-shell-content flex min-w-0 flex-1 flex-col">
        <Topbar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          userEmail={userEmail}
          supabasePublicEnv={supabasePublicEnv}
          activeAgency={activeAgency}
          agencies={agencies}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1600px] flex-1 px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] outline-none sm:px-6 sm:pt-6 md:pb-8 lg:px-8 lg:pb-10"
        >
          {commercialAccess?.read_only?<div role="status" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"><strong>Read-only workspace · {commercialAccess.status}</strong><p className="mt-1 text-xs">Existing authorized records remain available. Contact your agency owner or KIRALIS support to restore changes. <Link href="/settings" className="font-semibold underline">Settings</Link></p></div>:null}
          {commercialAccess?.reminder&&!commercialAccess.read_only&&pathname!=='/settings/subscription'?<div role="status" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{renewalMessage(commercialAccess.reminder)} <Link href="/settings/subscription" className="font-semibold underline">Subscription details</Link></div>:null}
          <div className="min-w-0">
            {children}
          </div>
        </main>


      </div>

      <MobileBottomNav
        onOpenMenu={() => setMobileMenuOpen(true)}
        menuOpen={mobileMenuOpen}
      />
    </div>
  );
}
