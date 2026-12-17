/**
 * src/lib/data/shared.ts
 *
 * Shared helpers for the GradePath Supabase data-access layer.
 *
 * Security model
 * --------------
 * Every function in this layer runs with the caller's Supabase session, so
 * Row Level Security (RLS) — defined in supabase/migrations — enforces that a
 * student can only read or write their own rows. The service-role key
 * (SUPABASE_SECRET_KEY) is never used here and must never reach the browser.
 *
 * Client selection
 * ----------------
 * `resolveClient()` defaults to the browser Supabase client
 * (src/utils/supabase/client.ts). Because the current app renders entirely on
 * the client, that default is correct for pages/components. A caller that runs
 * on the server (Server Component, Server Action, Route Handler) must pass the
 * SSR client explicitly, e.g.:
 *
 *   import { cookies } from "next/headers";
 *   import { createClient } from "@/utils/supabase/server";
 *   const cookieStore = await cookies();
 *   await listSemesterResults(createClient(cookieStore));
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/client";

/**
 * Uniform result shape returned by every data-layer function.
 * `error` is a human-readable message; `data` is null when `error` is set.
 */
export type DataResult<T> =
  | { data: T; error: null }
  | { data: null; error: string };

/** Wrap a successful value. */
export function ok<T>(data: T): DataResult<T> {
  return { data, error: null };
}

/** Wrap a failure with a readable message. */
export function fail<T = never>(message: string): DataResult<T> {
  return { data: null, error: message };
}

/**
 * Returns the provided client, or the browser client when none is given.
 * See the file header for when to pass an explicit (server) client.
 */
export function resolveClient(client?: SupabaseClient): SupabaseClient {
  return client ?? createClient();
}

/**
 * Returns the authenticated user's id (== profiles.id == auth.uid()), or null
 * when there is no valid session.
 */
export async function currentUserId(
  client: SupabaseClient
): Promise<string | null> {
  const { data, error } = await client.auth.getUser();
  if (error) return null;
  return data.user?.id ?? null;
}
