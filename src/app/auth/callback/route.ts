/**
 * src/app/auth/callback/route.ts
 *
 * Handles the redirect that Supabase sends after a user clicks a confirmation
 * or password-recovery link in their email.
 *
 * Depending on the configured Supabase auth flow the link resolves to either:
 *   - `?code=…`                    → PKCE flow (default for the SSR browser client)
 *   - `?token_hash=…&type=…`       → token-hash flow (custom email templates)
 *
 * We support both so the confirmation flow works regardless of which template
 * the project uses. On success we exchange the code/OTP for a session (writing
 * the auth cookies via the server client) and forward the user to `next`.
 * On failure we bounce back to /login with a human-readable reason.
 */

import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";
import { SAFE_DEFAULT_PATH, validateReturnPath } from "@/lib/navigation";

/** Only allow same-site, validated GradePath routes (prevents open redirects). */
function safePath(raw: string | null): string {
  return validateReturnPath(raw) ?? SAFE_DEFAULT_PATH;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = safePath(searchParams.get("next"));
  const errorDescription =
    searchParams.get("error_description") ?? searchParams.get("error");

  const fail = (message: string) =>
    NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(message)}`
    );

  // Supabase can bounce back with an explicit error (expired link, etc.).
  if (errorDescription) return fail(errorDescription);

  if (!code && !(tokenHash && type)) {
    return fail("This link is missing its security code. Please request a new one.");
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : await supabase.auth.verifyOtp({
        type: type as EmailOtpType,
        token_hash: tokenHash as string,
      });

  if (error) return fail(error.message);

  return NextResponse.redirect(`${origin}${next}`);
}
