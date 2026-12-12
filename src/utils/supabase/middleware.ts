import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

/**
 * Creates a Supabase client scoped to a single middleware request and returns
 * the (possibly cookie-updated) response.
 *
 * IMPORTANT: We must call supabase.auth.getClaims() (or getUser()) so that
 * the SSR client has a chance to detect an expired token, refresh it, and
 * write the new token back to the response via setAll(). Without this call
 * the session is never refreshed and users get randomly logged out.
 */
export async function updateSession(request: NextRequest) {
  // Start with a plain pass-through response. setAll() will replace this
  // whenever Supabase needs to write refreshed session cookies.
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        // 1. Stamp updated cookies onto the request so downstream server
        //    components see the new values.
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        // 2. Replace the response so we can attach Set-Cookie headers.
        supabaseResponse = NextResponse.next({ request });
        // 3. Attach every refreshed cookie to the outgoing response.
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // ── This is the critical call ──────────────────────────────────────────────
  // getClaims() reads the session from the request cookies. If the access
  // token is expired it will refresh it, calling setAll() above with the new
  // tokens. Never remove this or skip awaiting it.
  // We deliberately ignore the return value here — middleware only needs to
  // ensure the session cookies are refreshed; actual auth-gating belongs in
  // individual route handlers or Server Components.
  await supabase.auth.getClaims();

  return supabaseResponse;
}
