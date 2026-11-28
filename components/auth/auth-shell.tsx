'use client';

import * as React from 'react';
import Link from 'next/link';
import { CarFront, Moon, ShieldCheck, Sun } from 'lucide-react';
import type { SupportedLocale } from '@/lib/currency';
import { KiralisLogo } from '@/components/brand/kiralis-logo';
import { useAppPreferences } from '@/components/providers/app-preferences-provider';
import { AuthAlert } from './auth-alert';

export interface AuthLocalizedText {
  title?:string;subtitle?:string;footerPrompt?:string;
  footerLinkLabel?:string;footerLinkHref?:string;
}
export interface AuthShellProps {
  title:string;
  subtitle:string;
  supabaseConfigured:boolean;
  children:React.ReactNode;
  footer?:React.ReactNode;
  /** Backwards compatible page prop. Only English is rendered. */
  localizedText?:Partial<Record<SupportedLocale,AuthLocalizedText>>;
}
export function AuthShell({
  title,subtitle,supabaseConfigured,children,footer,localizedText,
}:AuthShellProps) {
  const {theme,toggleTheme}=useAppPreferences();
  const copy=localizedText?.en;
  const heading=copy?.title??title;
  const description=copy?.subtitle??subtitle;

  return (
    <main className="grid min-h-screen bg-[var(--kiralis-canvas)] text-slate-950 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] dark:bg-[#080E18] dark:text-white">
      <aside className="relative hidden min-h-screen flex-col overflow-hidden bg-[#101828] px-8 py-9 text-white lg:flex xl:px-12">
        <div className="relative z-10"><KiralisLogo variant="compact" tone="dark" size="lg"/></div>
        <div className="relative z-10 my-auto max-w-md py-20">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-400/10 px-3 py-1.5 text-[11px] font-semibold text-indigo-200">
            <CarFront className="h-3.5 w-3.5"/> RENTAL OPERATIONS
          </span>
          <h2 className="mt-7 font-display text-[clamp(2.4rem,3.5vw,3.75rem)] font-bold leading-[1.12] tracking-[-0.045em]">
            Your entire agency. One workspace.
          </h2>
          <p className="mt-5 max-w-sm text-sm leading-7 text-slate-300">
            Vehicles, bookings, customers and handovers. One private workspace for your agency and staff.
          </p>
          <div className="mt-8 flex flex-wrap gap-2.5">
            {['Fleet & compliance','Reservations','Customers','Finance'].map(x=>
              <span key={x} className="rounded-lg border border-slate-700 bg-slate-800/65 px-3 py-2 text-xs font-medium text-slate-200">{x}</span>)}
          </div>
        </div>
        <p className="relative z-10 flex items-center gap-2 border-t border-slate-700/70 pt-5 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 text-indigo-400"/> Private access for authorized rental staff
        </p>
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-48 h-[620px] w-[620px] rounded-full border border-indigo-500/15 shadow-[0_0_0_70px_rgba(78,93,193,.04),0_0_0_140px_rgba(78,93,193,.025)]"/>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="flex h-[64px] items-center justify-between border-b border-slate-200 px-5 sm:px-8 lg:justify-end lg:border-b-0 dark:border-slate-800">
          <Link href="/login" className="lg:hidden" aria-label="KIRALIS Home">
            <KiralisLogo variant="compact" size="md"/>
          </Link>
          <button type="button" onClick={toggleTheme}
            aria-label={theme==='dark'?'Switch to light theme':'Switch to dark theme'}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            {theme==='dark'?<Sun className="h-4 w-4"/>:<Moon className="h-4 w-4"/>}
          </button>
        </header>
        <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
          <section aria-label={heading} className="w-full max-w-[460px] rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_48px_-28px_rgba(15,23,42,.3)] sm:p-8 dark:border-slate-800 dark:bg-[#111827]">
            <div className="mb-7">
              <h1 className="font-display text-[30px] font-bold tracking-tight text-slate-950 dark:text-white">{heading}</h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{description}</p>
            </div>
            {!supabaseConfigured?<AuthAlert variant="warning">
              Sign-in is unavailable until the application administrator finishes setup.
            </AuthAlert>:null}
            {children}
            {footer?<div className="mt-6 border-t border-slate-100 pt-5 text-center text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
              {footer}
            </div>:copy?.footerLinkHref?<div className="mt-6 text-center text-xs text-slate-600 dark:text-slate-300">
              {copy.footerPrompt}{' '}
              <Link href={copy.footerLinkHref} className="font-semibold text-indigo-700 hover:underline dark:text-indigo-300">{copy.footerLinkLabel}</Link>
            </div>:null}
          </section>
        </div>
        <footer className="px-5 pb-6 text-center text-[11px] text-slate-500 dark:text-slate-400">
          <Link href="/welcome" className="font-medium text-indigo-700 hover:underline dark:text-indigo-300">About KIRALIS</Link> <span aria-hidden="true">·</span> <Link href="/pricing" className="font-medium text-indigo-700 hover:underline dark:text-indigo-300">Pricing</Link>
        </footer>
      </div>
    </main>
  );
}
