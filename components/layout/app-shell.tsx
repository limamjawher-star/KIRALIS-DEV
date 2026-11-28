'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { isOnboardingPath, type AgencySummary } from '@/lib/agency/types';
import { isPublicAuthPath } from '@/lib/auth/validation';
import type { SupabasePublicEnv } from '@/lib/supabase/env';
import { MobileBottomNav } from './mobile-bottom-nav';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

export interface AppShellProps {
  children: React.ReactNode;
  userEmail?: string | null;
  supabasePublicEnv?: SupabasePublicEnv | null;
  activeAgency?: AgencySummary | null;
  agencies?: AgencySummary[];
}

export function AppShell({
  children,
  userEmail = null,
  supabasePublicEnv = null,
  activeAgency = null,
  agencies = [],
}: AppShellProps) {
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isStandaloneShell =
    isPublicAuthPath(pathname) || isOnboardingPath(pathname) || pathname === '/team/accept';

  useEffect(() => {
    const id = requestAnimationFrame(() => setMobileMenuOpen(false));
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  if (isStandaloneShell) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen bg-[#F3F5F9] text-slate-950 dark:bg-[#080E18] dark:text-slate-100">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          userEmail={userEmail}
          supabasePublicEnv={supabasePublicEnv}
          activeAgency={activeAgency}
          agencies={agencies}
        />

        <main
          id="main-content"
          className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-4 pb-24 sm:px-6 sm:pt-5 md:pb-8 lg:px-8 lg:pb-10"
        >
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
