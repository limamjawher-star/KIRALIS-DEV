'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  FormField,
  getInputStateClasses,
  INPUT_BASE_CLASSES,
} from '@/components/ui/form-field';
import { performEmailRegistration } from '@/lib/auth/actions';
import { MIN_PASSWORD_LENGTH } from '@/lib/auth/validation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import type { SupabasePublicEnv } from '@/lib/supabase/env';
import { cn } from '@/lib/utils';
import { AuthAlert } from './auth-alert';

export interface SignupFormProps {
  supabasePublicEnv: SupabasePublicEnv | null;
}

export function SignupForm({ supabasePublicEnv }: SignupFormProps) {
  const router = useRouter();
  const supabaseConfigured = Boolean(supabasePublicEnv);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (!supabasePublicEnv) {
      setErrorMessage(
        'Sign-in is not configured. Contact the administrator.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient(supabasePublicEnv);
      const result = await performEmailRegistration(
        supabase.auth,
        {
          fullName,
          email,
          password,
          confirmPassword,
        },
        {
          configuredUrl: process.env.NEXT_PUBLIC_APP_URL,
          requestOrigin: window.location.origin,
        }
      );

      if (!result.ok) {
        setErrorMessage(
          result.error ??
            'Could not create your account. Check the details and try again.'
        );
        return;
      }

      router.replace(result.data?.redirectTo ?? '/verify-email');
      router.refresh();
    } catch {
      setErrorMessage(
        'Cannot reach the sign-in service. Check your connection.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {errorMessage ? (
        <AuthAlert variant="error">{errorMessage}</AuthAlert>
      ) : null}

      <FormField id="signup-full-name" label="Full name" required>
        <input
          id="signup-full-name"
          name="fullName"
          type="text"
          autoComplete="name"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          disabled={submitting}
          placeholder="e.g. Sarah Smith"
          className={cn(INPUT_BASE_CLASSES, getInputStateClasses(false))}
        />
      </FormField>

      <FormField id="signup-email" label="Work email" required>
        <input
          id="signup-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={submitting}
          placeholder="you@agency.com"
          className={cn(INPUT_BASE_CLASSES, getInputStateClasses(false))}
        />
      </FormField>

      <FormField
        id="signup-password"
        label="Password"
        required
        helperText={`At least ${MIN_PASSWORD_LENGTH} characters.`}
      >
        <div className="relative">
          <input
            id="signup-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={submitting}
            placeholder="Choose a secure password"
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
        id="signup-confirm-password"
        label="Confirm password"
        required
      >
        <input
          id="signup-confirm-password"
          name="confirmPassword"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          disabled={submitting}
          placeholder="Re-enter your password"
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
            <span>Creating account…</span>
          </>
        ) : (
          <>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Create account</span>
          </>
        )}
      </Button>
    </form>
  );
}
