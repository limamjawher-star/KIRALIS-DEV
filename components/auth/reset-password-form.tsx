'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  FormField,
  getInputStateClasses,
  INPUT_BASE_CLASSES,
} from '@/components/ui/form-field';
import { performLogout, performPasswordUpdate } from '@/lib/auth/actions';
import { MIN_PASSWORD_LENGTH } from '@/lib/auth/validation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import type { SupabasePublicEnv } from '@/lib/supabase/env';
import { cn } from '@/lib/utils';
import { AuthAlert } from './auth-alert';

export interface ResetPasswordFormProps {
  supabasePublicEnv: SupabasePublicEnv | null;
  hasRecoverySession: boolean;
}

export function ResetPasswordForm({
  supabasePublicEnv,
  hasRecoverySession,
}: ResetPasswordFormProps) {
  const router = useRouter();
  const supabaseConfigured = Boolean(supabasePublicEnv);
  const [sessionReady, setSessionReady] = useState(hasRecoverySession);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!supabasePublicEnv || sessionReady) {
      return;
    }

    const supabase = createSupabaseBrowserClient(supabasePublicEnv);
    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') {
        setSessionReady(true);
      }
    });

    supabase.auth.getUser().then(({ data }) => {
      if (active && data.user) {
        setSessionReady(true);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabasePublicEnv, sessionReady]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (!supabasePublicEnv) {
      setErrorMessage(
        'Sign-in is not configured. Contact the administrator.'
      );
      return;
    }

    if (!sessionReady) {
      setErrorMessage(
        'The reset session has expired. Request a new link by email.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient(supabasePublicEnv);
      const result = await performPasswordUpdate(supabase.auth, {
        password,
        confirmPassword,
      });

      if (!result.ok) {
        setErrorMessage(
          result.error ??
            'Could not update your password. Try again.'
        );
        return;
      }

      // Sign out cleanly after password reset so the user authenticates with the new password
      await performLogout(supabase.auth);
      await fetch('/auth/signout', { method: 'POST' }).catch(() => null);

      router.replace('/login?message=password_updated');
      router.refresh();
    } catch {
      setErrorMessage(
        'Cannot reach the sign-in service. Check your connection.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (supabaseConfigured && !sessionReady) {
    return (
      <div className="space-y-4">
        <AuthAlert variant="warning" title="Reset link expired">
          Ouvrez le lien reçu par e-mail depuis votre messagerie pour définir un
          nouveau mot de passe, ou demandez un nouveau lien ci-dessous.
        </AuthAlert>

        <Link
          href="/forgot-password"
          className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-blue-700 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          Request a new link
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {errorMessage ? (
        <AuthAlert variant="error">{errorMessage}</AuthAlert>
      ) : null}

      <FormField
        id="reset-password"
        label="New password"
        required
        helperText={`At least ${MIN_PASSWORD_LENGTH} characters.`}
      >
        <div className="relative">
          <input
            id="reset-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={submitting}
            placeholder="Choose a new password"
            className={cn(
              INPUT_BASE_CLASSES,
              getInputStateClasses(false),
              'pe-10'
            )}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={
              showPassword
                ? 'Hide password'
                : 'Show password'
            }
            className="absolute inset-y-0 end-0 inline-flex w-10 items-center justify-center text-slate-400 transition-colors hover:text-slate-700 focus-visible:outline-none focus-visible:text-blue-700 dark:text-slate-500 dark:hover:text-slate-200 cursor-pointer"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </FormField>

      <FormField
        id="reset-confirm-password"
        label="Confirm new password"
        required
      >
        <input
          id="reset-confirm-password"
          name="confirmPassword"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          disabled={submitting}
          placeholder="Re-enter the new password"
          className={cn(INPUT_BASE_CLASSES, getInputStateClasses(false))}
        />
      </FormField>

      <Button
        type="submit"
        variant="primary"
        disabled={submitting || !supabaseConfigured}
        className="mt-2 w-full"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Updating…</span>
          </>
        ) : (
          <>
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>Update password</span>
          </>
        )}
      </Button>
    </form>
  );
}
