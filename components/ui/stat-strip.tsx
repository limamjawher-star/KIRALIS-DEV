import React from 'react';
import { cn } from '@/lib/utils';

export interface StatStripItem {
  id: string;
  label: string;
  value: string;
  note: string;
  tone?: 'default' | 'brand' | 'success' | 'warning';
}

export interface StatStripProps {
  items: readonly StatStripItem[];
  className?: string;
}

const VALUE_TONE_CLASSES: Record<
  NonNullable<StatStripItem['tone']>,
  string
> = {
  default: 'text-slate-950 dark:text-white',
  brand: 'text-indigo-700 dark:text-indigo-300',
  success: 'text-emerald-700 dark:text-emerald-400',
  warning: 'text-amber-700 dark:text-amber-400',
};

const TOP_BAR_TONE_CLASSES: Record<
  NonNullable<StatStripItem['tone']>,
  string
> = {
  default: 'bg-slate-300 dark:bg-slate-700',
  brand: 'bg-indigo-600 dark:bg-indigo-400',
  success: 'bg-emerald-600 dark:bg-emerald-500',
  warning: 'bg-amber-500 dark:bg-amber-400',
};

export function StatStrip({ items, className }: StatStripProps) {
  const colsClass =
    items.length === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : 'grid-cols-2 lg:grid-cols-4';

  return (
    <div
      className={cn(
        'grid gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 shadow-[0_1px_3px_rgba(11,18,32,0.05)] dark:border-slate-800 dark:bg-slate-800 dark:shadow-none',
        colsClass,
        className
      )}
    >
      {items.map((item) => {
        const tone = item.tone ?? 'default';
        return (
          <div
            key={item.id}
            className="relative min-w-0 bg-white px-4 py-3.5 sm:px-5 sm:py-4 dark:bg-[#0F172A] dark:hover:bg-slate-900"
          >
            <div
              aria-hidden="true"
              className={cn('mb-2 h-[2px] w-5 rounded-full', TOP_BAR_TONE_CLASSES[tone])}
            />
            <p className="truncate text-xs font-semibold text-slate-600 dark:text-slate-400">
              {item.label}
            </p>
            <p
              className={cn(
                'mt-1.5 text-2xl font-semibold tracking-tight tabular-nums sm:text-[26px] sm:leading-none',
                VALUE_TONE_CLASSES[tone]
              )}
            >
              {item.value}
            </p>
            <p className="mt-2 text-[11px] font-medium text-slate-500 sm:text-xs dark:text-slate-400">
              {item.note}
            </p>
          </div>
        );
      })}
    </div>
  );
}
