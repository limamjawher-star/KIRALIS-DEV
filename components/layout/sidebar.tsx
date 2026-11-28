'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Moon, PanelLeftClose, PanelLeftOpen, Sun, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  getNavItemsByGroup,
  NAV_GROUP_ORDER,
  type NavItemConfig,
} from '@/lib/navigation';
import { KiralisLogo } from '@/components/brand/kiralis-logo';
import { useAppPreferences } from '@/components/providers/app-preferences-provider';
import { NavIcon } from '@/components/ui/nav-icon';
import { cn } from '@/lib/utils';

export interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function isRouteActive(pathname: string, item: NavItemConfig): boolean {
  if (item.href === '/') {
    return pathname === '/';
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const { dict, theme, toggleTheme } = useAppPreferences();

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile();
      }
    };
    const desktop = window.matchMedia('(min-width: 1024px)');
    const handleResize = () => { if (desktop.matches) onCloseMobile(); };
    desktop.addEventListener('change', handleResize);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      desktop.removeEventListener('change', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen, onCloseMobile]);

  const renderNavContent = (isCompact: boolean, isMobileDrawer = false) => {
    const onLinkClick = isMobileDrawer ? onCloseMobile : undefined;

    return (
      <div className="flex h-full flex-col bg-[var(--kiralis-sidebar)] text-slate-700 dark:text-slate-300">
        {/* Brand header */}
        <div
          className={cn(
            'flex h-[64px] shrink-0 items-center border-b border-slate-200 dark:border-slate-800',
            isCompact ? 'justify-center px-2' : 'justify-between px-4'
          )}
        >
          <Link
            href="/"
            onClick={onLinkClick}
            aria-label="KIRALIS"
            className="flex items-center rounded-lg py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400"
          >
            <KiralisLogo
              variant={isCompact ? 'mark' : 'compact'}
              size="md"
              tone="auto"
            />
          </Link>

          {!isMobileDrawer && !isCompact ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={dict.common.collapseSidebar}
              title={dict.common.collapseSidebar}
              className="hidden h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400 lg:inline-flex cursor-pointer"
            >
              <PanelLeftClose
                className="h-4 w-4 rtl:rotate-180"
                aria-hidden="true"
              />
            </button>
          ) : null}

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label={dict.common.closeNavigation}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* Navigation groups */}
        <nav
          aria-label={dict.common.workspace}
          className="flex-1 space-y-5 overflow-y-auto px-3 py-5"
        >
          {NAV_GROUP_ORDER.map((groupId) => {
            const items = getNavItemsByGroup(groupId);
            return (
              <div key={groupId} className="space-y-1">
                {!isCompact ? (
                  <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[.09em] text-slate-500 dark:text-slate-400">
                    {dict.navGroups[groupId]}
                  </p>
                ) : (
                  <div
                    aria-hidden="true"
                    className="mx-auto my-2 h-px w-6 bg-slate-200 dark:bg-slate-800"
                  />
                )}
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const active = isRouteActive(pathname, item);
                    const label = dict.modules[item.key].navLabel;
                    return (
                      <li key={item.key}>
                        <Link
                          href={item.href}
                          onClick={onLinkClick}
                          aria-current={active ? 'page' : undefined}
                          title={isCompact ? label : undefined}
                          className={cn(
                            'group relative flex items-center rounded-lg text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400',
                            isMobileDrawer ? 'min-h-[44px] py-2' : 'h-10',
                            isCompact ? 'justify-center px-0' : 'gap-3 px-3',
                            active
                              ? 'bg-indigo-50 font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-200 dark:ring-indigo-900'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                          )}
                        >
                          <NavIcon
                            name={item.icon}
                            className={cn(
                              'h-[17px] w-[17px] shrink-0 transition-colors',
                              active
                                ? 'text-indigo-600 dark:text-indigo-300'
                                : 'text-slate-500 group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-slate-100'
                            )}
                          />
                          {!isCompact ? (
                            <span className="truncate whitespace-nowrap">
                              {label}
                            </span>
                          ) : (
                            <span className="sr-only">{label}</span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {isMobileDrawer ? (
          <div className="shrink-0 border-t border-slate-200 dark:border-slate-800 bg-slate-50 p-4 dark:bg-slate-950">
            <button type="button" onClick={toggleTheme}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 focus-visible:ring-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400"
              aria-label={theme === 'dark' ? dict.common.toggleThemeLight : dict.common.toggleThemeDark}>
              {theme === 'dark' ? <Sun className="h-4 w-4" aria-hidden="true"/> : <Moon className="h-4 w-4" aria-hidden="true"/>}
              <span>{theme === 'dark' ? 'Light appearance' : 'Dark appearance'}</span>
            </button>
          </div>
        ) : null}

        {/* Desktop collapsed expand button */}
        {!isMobileDrawer && isCompact ? (
          <div className="shrink-0 border-t border-slate-200 dark:border-slate-800 px-3 py-3">
            <div className="flex justify-center">
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label={dict.common.expandSidebar}
                title={dict.common.expandSidebar}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400 cursor-pointer"
              >
                <PanelLeftOpen
                  className="h-4 w-4 rtl:rotate-180"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        ) : null}
      </div>
    );
  };

  const drawerOffsetX = -288;

  return (
    <>
      {/* Compact workspace navigation */}
      <aside
        className={cn(
          'hidden shrink-0 border-e border-slate-200 dark:border-slate-800 bg-[var(--kiralis-sidebar)] transition-[width] duration-200 ease-out lg:block',
          collapsed ? 'w-[72px]' : 'w-[232px]'
        )}
      >
        <div className="sticky top-0 h-dvh">{renderNavContent(collapsed)}</div>
      </aside>

      {/* Animated mobile slide-over drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label={dict.common.workspace}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
              aria-hidden="true"
              onClick={onCloseMobile}
            />
            <motion.aside
              initial={{ x: drawerOffsetX }}
              animate={{ x: 0 }}
              exit={{ x: drawerOffsetX }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex h-full w-[288px] max-w-[85vw] flex-col overflow-hidden rounded-e-xl border-e border-slate-200 bg-[var(--kiralis-sidebar)] shadow-2xl dark:border-slate-800"
            >
              {renderNavContent(false, true)}
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
