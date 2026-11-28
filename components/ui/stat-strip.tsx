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
      : 'grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4';

  return (
    <div
      className={cn(
        'grid min-w-0 gap-3',
        colsClass,
        className
      )}
    >
      {items.map((item) => {
        const tone = item.tone ?? 'default';
        return (
          <div
            key={item.id}
            className="relative flex min-h-[132px] min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-[#111827]"
          >
            <div
              aria-hidden="true"
              className={cn('mb-2 h-[2px] w-5 rounded-full', TOP_BAR_TONE_CLASSES[tone])}
            />
            <p className="break-words text-xs font-semibold text-slate-600 dark:text-slate-400">
              {item.label}
            </p>
            <p
              className={cn(
                'mt-2 break-words font-display text-2xl font-bold tracking-tight tabular-nums sm:text-[28px]',
                VALUE_TONE_CLASSES[tone]
              )}
            >
              {item.value}
            </p>
            <p className="mt-auto pt-3 text-xs font-medium text-slate-500 sm:text-xs dark:text-slate-400">
              {item.note}
            </p>
          </div>
        );
      })}
    </div>
  );
}
