import type { Metadata } from 'next';
import {queryString} from '@/lib/auth/validation';
import { AuthShell } from '@/components/auth/auth-shell';
import { VerifyEmailCard } from '@/components/auth/verify-email-card';
import { getOptionalSupabaseEnv } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Verify email — KIRALIS',
};

interface VerifyEmailPageProps {
  searchParams: Promise<{
    email?: string|string[];
  }>;
}

export default async function VerifyEmailPage({
  searchParams,
}: VerifyEmailPageProps) {
  const params = await searchParams;
  const supabasePublicEnv = getOptionalSupabaseEnv(process.env);

  return (
    <AuthShell
      title="Verify your email"
      subtitle="Confirm your email address to activate your account."
      supabaseConfigured={Boolean(supabasePublicEnv)}
    >
      <VerifyEmailCard
        supabasePublicEnv={supabasePublicEnv}
        initialEmail={queryString(params.email)}
      />
    </AuthShell>
  );
}
