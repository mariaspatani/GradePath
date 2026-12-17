/**
 * src/lib/data/uploads.ts
 *
 * Read-only access to the uploads table (marksheet files pending/undergone OCR).
 *
 * Creation and cancellation are NOT here: uploads rows must only be created by
 * the trusted server path (src/lib/actions/uploadActions.ts), which runs with
 * the service role. There is deliberately no INSERT RLS policy for students.
 * These functions are limited to reading the student's own upload rows.
 *
 * Ownership is enforced by RLS. See
 * supabase/migrations/20250101000005_rls_policies.sql.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Upload, UploadStatus } from "@/lib/database.types";
import { resolveClient, currentUserId, ok, fail, type DataResult } from "./shared";

export interface UploadFilter {
  status?: UploadStatus;
  semesterNumber?: number;
}

export async function listUploads(
  filter: UploadFilter = {},
  client?: SupabaseClient
): Promise<DataResult<Upload[]>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  let query = sb.from("uploads").select("*").eq("profile_id", uid);
  if (filter.status) query = query.eq("status", filter.status);
  if (filter.semesterNumber) query = query.eq("semester_number", filter.semesterNumber);

  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) return fail(error.message);
  return ok((data ?? []) as Upload[]);
}

export async function getUpload(
  id: string,
  client?: SupabaseClient
): Promise<DataResult<Upload>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("uploads")
    .select("*")
    .eq("id", id)
    .eq("profile_id", uid)
    .maybeSingle();

  if (error) return fail(error.message);
  if (!data) return fail("Upload not found.");
  return ok(data as Upload);
}
