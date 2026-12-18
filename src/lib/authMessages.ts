/**
 * src/lib/authMessages.ts
 *
 * Turns low-level Supabase auth errors into clear, actionable messages so the
 * UI never shows a bare "Network Error" when a more specific reason is known.
 *
 * The three failure classes we deliberately separate:
 *   1. Network / fetch failures  → the request never reached Supabase.
 *   2. Known API error codes     → e.g. invalid_credentials, email_not_confirmed.
 *   3. Everything else           → surface the server's own message.
 */

import type { AuthError } from "@supabase/supabase-js";

/** True when the failure looks like a client-side connectivity problem. */
export function isNetworkError(error: AuthError): boolean {
  if (error.name === "AuthRetryableFetchError") return true;
  if (typeof error.status === "number" && error.status === 0) return true;
  return /fetch|network|failed to fetch|load failed|networkerror|connection/i.test(
    error.message ?? ""
  );
}

const NETWORK_MESSAGE =
  "We couldn't reach the authentication service. This is usually a connection " +
  "problem — check your internet connection, and if you use an ad-blocker, VPN " +
  "or corporate firewall, try disabling it for this site, then try again.";

/** Maps a Supabase auth error to a friendly message for the given view. */
export function describeAuthError(
  error: AuthError,
  view: "signin" | "signup" | "forgot" | "reset"
): string {
  if (isNetworkError(error)) return NETWORK_MESSAGE;

  const code = (error as AuthError & { code?: string }).code ?? "";
  const message = error.message ?? "";

  switch (code) {
    case "invalid_credentials":
      return "Incorrect email or password. Please double-check and try again.";
    case "email_not_confirmed":
      return "This account is not confirmed in Supabase yet. To allow immediate sign-in without email confirmation, disable 'Confirm email' in Supabase Dashboard → Authentication → Providers → Email.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Try signing in instead.";
    case "weak_password":
      return "That password is too weak. Use at least 8 characters, mixing letters and numbers.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many attempts just now. Please wait a minute before trying again.";
    case "same_password":
      return "Your new password must be different from your current one.";
    case "validation_failed":
      return "Please enter a valid email address.";
    case "signup_disabled":
      return "New signups are currently disabled for this project.";
    case "otp_expired":
      return "That link has expired. Please request a new one and try again.";
  }

  // Fall back to a keyword sniff for known GoTrue messages.
  const lower = message.toLowerCase();
  if (lower.includes("email not confirmed")) {
    return "This account is not confirmed in Supabase yet. Disable 'Confirm email' in Supabase Dashboard → Authentication → Providers → Email to allow immediate sign-in.";
  }
  if (lower.includes("invalid login credentials")) {
    return "Incorrect email or password. Please double-check and try again.";
  }
  if (lower.includes("for security purposes")) {
    return "Please wait a few seconds before requesting another email.";
  }

  // Generic, but never the bare network text — include the real reason.
  if (view === "signup") return message || "We couldn't create your account. Please try again.";
  if (view === "forgot") return message || "We couldn't send the reset email. Please try again.";
  if (view === "reset") return message || "We couldn't update your password. Please try again.";
  return message || "We couldn't sign you in. Please try again.";
}

/**
 * Returns a human-readable message when the required Supabase environment
 * variables are missing, or null when the client is configured correctly.
 */
export function authConfigIssue(): string | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    return "Authentication isn't configured: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set. Please contact the administrator.";
  }
  return null;
}
