'use client';

import React, { useState } from 'react';
import { Loader2, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  FormField,
  getInputStateClasses,
  INPUT_BASE_CLASSES,
} from '@/components/ui/form-field';
import { performPasswordResetRequest } from '@/lib/auth/actions';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import type { SupabasePublicEnv } from '@/lib/supabase/env';
import { cn } from '@/lib/utils';
import { AuthAlert } from './auth-alert';

export interface ForgotPasswordFormProps {
  supabasePublicEnv: SupabasePublicEnv | null;
  initialError?: string | null;
}

export function ForgotPasswordForm({
  supabasePublicEnv,
  initialError,
}: ForgotPasswordFormProps) {
  const supabaseConfigured = Boolean(supabasePublicEnv);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    initialError ?? null
  );
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSubmitted(false);

    if (!supabasePublicEnv) {
      setErrorMessage(
        'Sign-in is not configured. Contact the administrator.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient(supabasePublicEnv);
      const result = await performPasswordResetRequest(supabase.auth, email, {
        configuredUrl: process.env.NEXT_PUBLIC_APP_URL,
        requestOrigin: window.location.origin,
      });

      if (!result.ok) {
        setErrorMessage(
          result.error ??
            'Could not send a reset email. Try again.'
        );
        return;
      }

      setSubmitted(true);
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

      {submitted ? (
        <AuthAlert variant="success" title="Request received">
          Si un compte est associé à cette adresse e-mail, un lien de
          réinitialisation vient d’être envoyé. Consultez votre boîte de
          réception.
        </AuthAlert>
      ) : null}

      <FormField
        id="forgot-email"
        label="Email address"
        required
        helperText="We'll email a secure reset link."
      >
        <input
          id="forgot-email"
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

      <Button
        type="submit"
        variant="primary"
        disabled={submitting || !supabaseConfigured}
        className="w-full"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Sending…</span>
          </>
        ) : (
          <>
            <Mail className="h-4 w-4" aria-hidden="true" />
            <span>Send reset link</span>
          </>
        )}
      </Button>
    </form>
  );
}
