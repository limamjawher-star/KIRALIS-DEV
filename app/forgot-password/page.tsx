import type { Metadata } from 'next';
import Link from 'next/link';
import {knownQueryMessage} from '@/lib/auth/validation';
import { AuthShell } from '@/components/auth/auth-shell';
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form';
import { getOptionalSupabaseEnv } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Forgot password — KIRALIS',
};

const ERROR_MESSAGES: Record<string, string> = {
  recovery_link_invalid:
    'This reset link is invalid or expired. Enter your email to request a new one.',
};

interface ForgotPasswordPageProps {
  searchParams: Promise<{
    error?: string|string[];
  }>;
}

export default async function ForgotPasswordPage({
  searchParams,
}: ForgotPasswordPageProps) {
  const params = await searchParams;
  const supabasePublicEnv = getOptionalSupabaseEnv(process.env);
  const initialError = knownQueryMessage(ERROR_MESSAGES,params.error);

  return (
    <AuthShell
      title="Forgot password"
      subtitle="Enter your email to reset your password."
      supabaseConfigured={Boolean(supabasePublicEnv)}
      footer={
        <p>
          Remember your password?{' '}
          <Link
            href="/login"
            className="font-semibold text-blue-700 hover:text-blue-800 hover:underline dark:text-blue-400 dark:hover:text-blue-300"
          >
            Back to sign in
          </Link>
        </p>
      }
    >
      <ForgotPasswordForm
        supabasePublicEnv={supabasePublicEnv}
        initialError={initialError}
      />
    </AuthShell>
  );
}
