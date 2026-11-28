/**
 * Pure authentication validation, route classification, open-redirect protection,
 * and French error mapping helpers for KIRALIS Phase 4A.
 */

export const PUBLIC_AUTH_ROUTES = [
  '/login',
  '/signup',
  '/verify-email',
  '/forgot-password',
  '/reset-password',
] as const;

export const AUTH_ENTRY_ROUTES = [
  '/login',
  '/signup',
  '/forgot-password',
] as const;

export const NO_STORE_CACHE_HEADERS: Readonly<Record<string, string>> = {
  'Cache-Control': 'private, no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MIN_PASSWORD_LENGTH = 8;

/**
 * Returns true if the pathname is a public authentication page,
 * Supabase auth callback endpoint, or public health probe.
 */
export function isPublicAuthPath(pathname: string): boolean {
  const normalized = pathname.trim() || '/';
  // Exact public commercial routes contain no tenant data.
  if (['/pricing','/pricing/','/welcome','/welcome/'].includes(normalized)) return true;

  if (
    PUBLIC_AUTH_ROUTES.some(
      (route) => normalized === route || normalized.startsWith(`${route}/`)
    )
  ) {
    return true;
  }

  if (normalized === '/auth' || normalized.startsWith('/auth/')) {
    return true;
  }

  if (normalized === '/api/health' || normalized.startsWith('/api/health/')) {
    return true;
  }

  return false;
}

/**
 * Returns true for auth entry pages that an already-authenticated user
 * should be redirected away from (excludes /reset-password and /verify-email).
 */
export function isAuthEntryRoute(pathname: string): boolean {
  const normalized = pathname.trim() || '/';
  return AUTH_ENTRY_ROUTES.some(
    (route) => normalized === route || normalized.startsWith(`${route}/`)
  );
}

/**
 * Validates a post-authentication redirect target and blocks open redirects
 * and redirect loops back into auth pages.
 */
export function sanitizeNextRedirectPath(
  rawNext: unknown,
  fallback = '/'
): string {
  if (typeof rawNext !== 'string' || !rawNext) {
    return fallback;
  }

  const trimmed = rawNext.trim();
  if (!trimmed) {
    return fallback;
  }

  // Must be an internal single-slash relative path without backslashes or control chars
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, 'http://localhost');
    if (parsed.origin !== 'http://localhost') {
      return fallback;
    }

    const candidatePath = parsed.pathname;
    // Dot-segment normalization may produce a protocol-relative destination.
    const decodedPath = decodeURIComponent(candidatePath);
    if (candidatePath.startsWith('//') || decodedPath.startsWith('//') ||
        decodedPath.includes('\\') || /[\u0000-\u001F\u007F]/.test(decodedPath)) {
      return fallback;
    }
    if (new URL(candidatePath, 'http://localhost').origin !== 'http://localhost') {
      return fallback;
    }
    // Prevent redirect loops into auth entry/callback routes
    if (
      isAuthEntryRoute(decodedPath) ||
      decodedPath === '/verify-email' ||
      decodedPath === '/auth' ||
      decodedPath.startsWith('/auth/')
    ) {
      return fallback;
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function validateEmail(rawEmail: string): string | null {
  const email = rawEmail.trim();
  if (!email) {
    return 'Enter your email address.';
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validatePassword(
  password: string,
  options: { requireMinimumLength?: boolean } = {}
): string | null {
  if (!password) {
    return 'Enter your password.';
  }
  if (
    options.requireMinimumLength !== false &&
    password.length < MIN_PASSWORD_LENGTH
  ) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return null;
}

export function validatePasswordConfirmation(
  password: string,
  confirmation: string
): string | null {
  if (!confirmation) {
    return 'Confirm your password.';
  }
  if (password !== confirmation) {
    return 'Passwords do not match.';
  }
  return null;
}

/**
 * Translates Supabase Auth error codes/messages into clear English user messages
 * without exposing raw internal error traces.
 */
export function mapSupabaseAuthErrorToFrench(
  message?: string | null,
  code?: string | null
): string {
  const normalizedCode = (code ?? '').toLowerCase();
  const normalizedMsg = (message ?? '').toLowerCase();

  if (
    normalizedCode === 'invalid_credentials' ||
    normalizedMsg.includes('invalid login credentials') ||
    normalizedMsg.includes('invalid_credentials')
  ) {
    return 'Incorrect email or password.';
  }

  if (
    normalizedCode === 'email_not_confirmed' ||
    normalizedMsg.includes('email not confirmed')
  ) {
    return 'Your email is not verified. Check your inbox to activate your account.';
  }

  if (
    normalizedCode === 'user_already_exists' ||
    normalizedMsg.includes('user already registered') ||
    normalizedMsg.includes('already been registered')
  ) {
    return 'An account already exists with this email address.';
  }

  if (
    normalizedCode === 'weak_password' ||
    normalizedMsg.includes('password should be at least')
  ) {
    return `Password is too weak. Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (
    normalizedCode === 'same_password' ||
    normalizedMsg.includes('new password should be different')
  ) {
    return 'Choose a password different from your previous one.';
  }

  if (
    normalizedCode === 'over_email_send_rate_limit' ||
    normalizedCode === 'over_request_rate_limit' ||
    normalizedMsg.includes('rate limit') ||
    normalizedMsg.includes('too many requests') ||
    normalizedMsg.includes('for security purposes')
  ) {
    return 'Too many attempts. Please try again later.';
  }

  if (
    normalizedCode === 'otp_expired' ||
    normalizedMsg.includes('expired') ||
    normalizedMsg.includes('invalid token') ||
    normalizedMsg.includes('token has expired')
  ) {
    return 'This link has expired or is invalid. Request a new one.';
  }

  if (
    normalizedMsg.includes('missing or invalid next_public_supabase') ||
    normalizedMsg.includes('missing next_public_supabase')
  ) {
    return 'Sign-in is not configured for this application.';
  }

  return 'Sign-in failed. Please try again.';
}

/** Ignore repeated or inherited query keys instead of rendering untrusted values. */
export function queryString(value:unknown):string|null{return typeof value==='string'?value:null;}
export function knownQueryMessage(messages:Readonly<Record<string,string>>,value:unknown):string|null{const key=queryString(value);return key!==null&&Object.prototype.hasOwnProperty.call(messages,key)?messages[key]:null;}
