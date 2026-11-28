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
      <SignupForm supabasePublicEnv={supabasePublicEnv} />
    </AuthShell>
  );
}
