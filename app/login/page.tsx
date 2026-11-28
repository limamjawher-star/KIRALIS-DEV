import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/auth-shell';
import { LoginForm } from '@/components/auth/login-form';
import { sanitizeNextRedirectPath,knownQueryMessage } from '@/lib/auth/validation';
import { getOptionalSupabaseEnv } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sign in — KIRALIS',
};

const ERROR_MESSAGES: Record<string, string> = {
  auth_callback_error:
    'Your sign-in link is invalid or expired. Please try again.',
  verification_link_invalid:
    'This verification link is invalid or expired. Request a new email.',
};

const NOTICE_MESSAGES: Record<string, string> = {
  password_updated:
    'Your password has been updated. You can sign in.',
  signed_out: 'You have signed out.',
};

interface LoginPageProps {
  searchParams: Promise<{
    next?: string|string[];
    error?: string|string[];
    message?: string|string[];
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const supabasePublicEnv = getOptionalSupabaseEnv(process.env);
  const nextPath = sanitizeNextRedirectPath(params.next, '/');
  const initialError = knownQueryMessage(ERROR_MESSAGES,params.error);
  const initialNotice = knownQueryMessage(NOTICE_MESSAGES,params.message);

  return (
    <AuthShell
      title="Sign in"
      subtitle="Access your agency workspace."
      supabaseConfigured={Boolean(supabasePublicEnv)}
      localizedText={{
        fr: {
          title: 'Connexion',
          subtitle: 'Accédez à votre espace de gestion KIRALIS.',
          footerPrompt: 'Pas encore de compte ?',
          footerLinkLabel: 'Créer un compte',
          footerLinkHref: '/signup',
        },
        en: {
          title: 'Sign in',
          subtitle: 'Access your KIRALIS agency management workspace.',
          footerPrompt: 'Don’t have an account yet?',
          footerLinkLabel: 'Create an account',
          footerLinkHref: '/signup',
        },
        ar: {
          title: 'تسجيل الدخول',
          subtitle: 'ادخل إلى مساحة إدارة وكالتك على KIRALIS.',
          footerPrompt: 'ليس لديك حساب بعد؟',
          footerLinkLabel: 'إنشاء حساب',
          footerLinkHref: '/signup',
        },
      }}
      footer={
        <p>
          New to KIRALIS?{' '}
          <Link
            href="/signup"
            className="font-semibold text-[#1D4ED8] hover:text-[#1E40AF] hover:underline dark:text-blue-400 dark:hover:text-blue-300"
          >
            Create account
          </Link>
        </p>
      }
    >
      <LoginForm
        supabasePublicEnv={supabasePublicEnv}
        nextPath={nextPath}
        initialError={initialError}
        initialNotice={initialNotice}
      />
    </AuthShell>
  );
}
