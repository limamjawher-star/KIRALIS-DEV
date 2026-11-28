import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/auth-shell';
import { ResetPasswordForm } from '@/components/auth/reset-password-form';
import { getOptionalSupabaseEnv } from '@/lib/supabase/env';
import { getAuthenticatedUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Reset password — KIRALIS',
};

export default async function ResetPasswordPage() {
  const authState = await getAuthenticatedUser();
  const supabasePublicEnv = getOptionalSupabaseEnv(process.env);

  return (
    <AuthShell
      title="Reset password"
      subtitle="Choose a new password for your account."
      supabaseConfigured={Boolean(supabasePublicEnv)}
      footer={
        <p>
          <Link
            href="/login"
            className="font-semibold text-blue-700 hover:text-blue-800 hover:underline dark:text-blue-400 dark:hover:text-blue-300"
          >
            Back to sign in
          </Link>
        </p>
      }
    >
      <ResetPasswordForm
        supabasePublicEnv={supabasePublicEnv}
        hasRecoverySession={Boolean(authState.user)}
      />
    </AuthShell>
  );
}
