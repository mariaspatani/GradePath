/**
 * src/utils/supabase/admin.ts
 *
 * Server-only Supabase admin client.
 *
 * Uses SUPABASE_SECRET_KEY (service-role key) which bypasses Row Level
 * Security on both tables and Storage. This file must NEVER be imported
 * from client components or any file with "use client".
 *
 * The secret key has no NEXT_PUBLIC_ prefix, so Next.js will not bundle
 * it into client-side code. TypeScript will error if this module is
 * imported in a client component that reaches the browser bundle.
 */

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl) {
  throw new Error("Missing env: NEXT_PUBLIC_SUPABASE_URL");
}
if (!supabaseSecretKey) {
  throw new Error("Missing env: SUPABASE_SECRET_KEY");
}

/**
 * Returns a Supabase client authenticated with the service-role key.
 * Bypasses all RLS policies. Use only in Server Actions, Route Handlers,
 * or other server-only code paths.
 */
export function createAdminClient() {
  return createClient(supabaseUrl!, supabaseSecretKey!, {
    auth: {
      // Disable automatic session persistence — this is a server-only
      // admin client and should never store session state.
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
