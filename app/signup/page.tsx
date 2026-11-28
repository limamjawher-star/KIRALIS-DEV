import {KIRALIS_OFFER,trialLabel} from '@/lib/subscription';
import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/auth-shell';
import { SignupForm } from '@/components/auth/signup-form';
import { getOptionalSupabaseEnv } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Create account — KIRALIS',
};

export default function SignupPage() {
  const supabasePublicEnv = getOptionalSupabaseEnv(process.env);

  return (
    <AuthShell
      title="Create account"
      subtitle="Set up an account for your rental agency."
      supabaseConfigured={Boolean(supabasePublicEnv)}
      footer={
        <p>
          Already have an account?{' '}
          <Link
            href="/login"
            className="font-semibold text-blue-700 hover:text-blue-800 hover:underline dark:text-blue-400 dark:hover:text-blue-300"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <div className="mb-5 rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-900 dark:bg-indigo-950/30"><p className="text-sm font-semibold text-indigo-800 dark:text-indigo-200">{trialLabel}</p><p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">Then {KIRALIS_OFFER.monthly} TND/month or {KIRALIS_OFFER.annual} TND/year per agency. Activation is arranged manually; no automatic charges.</p><Link href="/pricing" className="mt-2 inline-block text-xs font-semibold text-indigo-700 underline dark:text-indigo-300">View pricing</Link></div>
      <SignupForm supabasePublicEnv={supabasePublicEnv} />
    </AuthShell>
  );
}
