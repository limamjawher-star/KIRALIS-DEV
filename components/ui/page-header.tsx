'use client';

import React from 'react';

export interface PageHeaderProps {
  title: string;
  description?: string;
  /** Deprecated migration metadata, intentionally not shown to staff. */
  plannedPhase?: string;
  meta?: string;
  action?: React.ReactNode;
}

export function PageHeader({ title, description, meta, action }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3 pb-1 sm:items-center">
      <div className="min-w-0 max-w-full">
        {meta ? <p className="mb-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">{meta}</p> : null}
        <h1 className="font-display break-words text-2xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-[26px]">
          {title}
        </h1>
        {description ? <p className="mt-1.5 max-w-2xl break-words text-sm text-slate-600 dark:text-slate-300">
          {description}
        </p> : null}
      </div>
      {action ? <div className="flex min-h-11 min-w-0 max-w-full flex-wrap items-center gap-2">{action}</div> : null}
    </header>
  );
}
