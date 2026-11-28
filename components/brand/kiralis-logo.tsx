import React from 'react';
import { cn } from '@/lib/utils';

export type LogoSize = 'sm' | 'md' | 'lg';
export type LogoVariant = 'full' | 'compact' | 'mark';
export type LogoTone = 'auto' | 'dark' | 'light';

export interface KiralisMarkProps {
  size?: LogoSize;
  tone?: LogoTone;
  className?: string;
}

const MARK_SIZE_CLASSES: Record<LogoSize, string> = {
  sm: 'h-7 w-7',
  md: 'h-8 w-8',
  lg: 'h-11 w-11',
};

/** The two lanes form a K: a precise directional mark for rental operations. */
export function KiralisMark({size='md',tone='auto',className}:KiralisMarkProps){
 return <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className={cn('shrink-0',MARK_SIZE_CLASSES[size],className)}>
  <rect width="40" height="40" rx="11" fill={tone==='dark'?'#dcefe4':'#102d2b'}/>
  <path d="M10 9h5v22h-5z" fill={tone==='dark'?'#102d2b':'#eef6ef'}/>
  <path d="M18 20 28 9h6L23.8 20 34 31h-6L18 20Z" fill={tone==='dark'?'#075e56':'#a9d9c5'}/>
  <path d="M19 9h4l-4 5z" fill={tone==='dark'?'#102d2b':'#eef6ef'}/>
 </svg>;
}

export interface KiralisLogoProps {
  variant?: LogoVariant;
  size?: LogoSize;
  tone?: LogoTone;
  subtitle?: string;
  className?: string;
}

const WORDMARK_SIZE_CLASSES: Record<LogoSize, string> = {
  sm: 'text-[15px]',
  md: 'text-[17px]',
  lg: 'text-[22px]',
};

export function KiralisLogo({
  variant = 'compact',
  size = 'md',
  tone = 'auto',
  subtitle,
  className,
}: KiralisLogoProps) {
  if (variant === 'mark') {
    return <KiralisMark size={size} tone={tone} className={className} />;
  }

  const wordmarkToneClass =
    tone === 'dark'
      ? 'text-white'
      : tone === 'light'
        ? 'text-[#102d2b]'
        : 'text-[#102d2b] dark:text-white';

  const subtitleToneClass =
    tone === 'dark'
      ? 'text-slate-400'
      : tone === 'light'
        ? 'text-slate-500'
        : 'text-slate-500 dark:text-slate-400';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0',
        className
      )}
    >
      <KiralisMark size={size} tone={tone} />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-display font-extrabold tracking-[-0.055em]',
            wordmarkToneClass,
            WORDMARK_SIZE_CLASSES[size]
          )}
        >
          KIRALIS
        </span>
        {variant === 'full' && subtitle ? (
          <span
            className={cn(
              'mt-0.5 text-[11px] font-medium tracking-normal',
              subtitleToneClass
            )}
          >
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  );
}
