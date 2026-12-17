/**
 * src/lib/data/marks.ts
 *
 * Data access for current_marks — the internal/series/practical/external marks
 * a student records against a course result for the current semester.
 * `entry_type` distinguishes actual (already earned) marks from expected
 * (projected external exam) marks.
 *
 * Ownership is enforced by RLS and by the
 * trg_current_marks_check_profile_ownership trigger. See
 * supabase/migrations/20250101000003_student_data_tables.sql.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { CurrentMark, MarkEntryType } from "@/lib/database.types";
import { resolveClient, currentUserId, ok, fail, type DataResult } from "./shared";

export interface CurrentMarkInput {
  course_result_id: string;
  assessment_component_id?: string | null;
  component_code?: string | null;
  entry_type?: MarkEntryType;
  marks_obtained: number;
  maximum_marks: number;
  notes?: string | null;
}

export async function listCurrentMarks(
  courseResultId: string,
  client?: SupabaseClient
): Promise<DataResult<CurrentMark[]>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("current_marks")
    .select("*")
    .eq("course_result_id", courseResultId)
    .eq("profile_id", uid)
    .order("created_at", { ascending: true });

  if (error) return fail(error.message);
  return ok((data ?? []) as CurrentMark[]);
}

/** All current-semester marks for the student (dashboard/aggregate queries). */
export async function listCurrentMarksForProfile(
  client?: SupabaseClient
): Promise<DataResult<CurrentMark[]>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("current_marks")
    .select("*")
    .eq("profile_id", uid)
    .order("created_at", { ascending: true });

  if (error) return fail(error.message);
  return ok((data ?? []) as CurrentMark[]);
}

/**
 * Inserts or updates a mark for a (course_result, component, entry_type) slot,
 * matching the current_marks_result_component_type_unique constraint.
 *
 * Note: when `component_code` is null, PostgreSQL treats each NULL as distinct,
 * so the upsert conflict target will not match and a new row is inserted
 * instead. Supply a `component_code` (or `assessment_component_id` alongside a
 * code) for idempotent upserts.
 */
export async function upsertCurrentMark(
  input: CurrentMarkInput,
  client?: SupabaseClient
): Promise<DataResult<CurrentMark>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  if (!Number.isFinite(input.maximum_marks) || input.maximum_marks <= 0) {
    return fail("Maximum marks must be greater than 0.");
  }
  if (!Number.isFinite(input.marks_obtained) || input.marks_obtained < 0) {
    return fail("Marks obtained cannot be negative.");
  }
  if (input.marks_obtained > input.maximum_marks) {
    return fail("Marks obtained cannot exceed maximum marks.");
  }

  const { data, error } = await sb
    .from("current_marks")
    .upsert(
      { ...input, profile_id: uid },
      { onConflict: "course_result_id,component_code,entry_type" }
    )
    .select("*")
    .single();

  if (error) return fail(error.message);
  return ok(data as CurrentMark);
}

export async function deleteCurrentMark(
  id: string,
  client?: SupabaseClient
): Promise<DataResult<{ id: string }>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { error } = await sb
    .from("current_marks")
    .delete()
    .eq("id", id)
    .eq("profile_id", uid);

  if (error) return fail(error.message);
  return ok({ id });
}
