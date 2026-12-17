/**
 * src/lib/data/results.ts
 *
 * Data access for a student's academic results:
 *   • semester_results — one row per (student, semester, result_type)
 *   • course_results   — subject-wise results belonging to a semester result
 *
 * Ownership is enforced by RLS (profile_id = auth.uid()) and, for
 * course_results, by the trg_course_results_check_profile_ownership trigger.
 * See supabase/migrations/20250101000003_student_data_tables.sql.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  CourseResult,
  EntrySource,
  ResultStatus,
  ResultType,
  SemesterResult,
} from "@/lib/database.types";
import { resolveClient, currentUserId, ok, fail, type DataResult } from "./shared";

// ─── semester_results ────────────────────────────────────────────────────────

export interface SemesterResultInput {
  semester_number: number;
  student_academic_profile_id?: string | null;
  semester_id?: string | null;
  /** Set when only the semester SGPA is known (no subject-wise detail). */
  sgpa_direct?: number | null;
  total_credits_direct?: number | null;
  entry_source?: EntrySource;
  result_type?: ResultType;
  exam_session?: string | null;
  academic_year?: string | null;
  notes?: string | null;
}

export interface SemesterResultFilter {
  resultType?: ResultType;
  semesterNumber?: number;
}

/** A semester result joined with its subject-wise course results. */
export interface SemesterResultWithCourses extends SemesterResult {
  course_results: CourseResult[];
}

export async function listSemesterResults(
  filter: SemesterResultFilter = {},
  client?: SupabaseClient
): Promise<DataResult<SemesterResult[]>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  let query = sb.from("semester_results").select("*").eq("profile_id", uid);
  if (filter.resultType) query = query.eq("result_type", filter.resultType);
  if (filter.semesterNumber) query = query.eq("semester_number", filter.semesterNumber);

  const { data, error } = await query.order("semester_number", { ascending: true });
  if (error) return fail(error.message);
  return ok((data ?? []) as SemesterResult[]);
}

export async function getSemesterResult(
  id: string,
  client?: SupabaseClient
): Promise<DataResult<SemesterResult>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("semester_results")
    .select("*")
    .eq("id", id)
    .eq("profile_id", uid)
    .maybeSingle();

  if (error) return fail(error.message);
  if (!data) return fail("Semester result not found.");
  return ok(data as SemesterResult);
}

/** Loads one semester result together with all of its course results. */
export async function getSemesterResultWithCourses(
  id: string,
  client?: SupabaseClient
): Promise<DataResult<SemesterResultWithCourses>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("semester_results")
    .select("*, course_results(*)")
    .eq("id", id)
    .eq("profile_id", uid)
    .maybeSingle();

  if (error) return fail(error.message);
  if (!data) return fail("Semester result not found.");
  return ok(data as SemesterResultWithCourses);
}

export async function createSemesterResult(
  input: SemesterResultInput,
  client?: SupabaseClient
): Promise<DataResult<SemesterResult>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  if (
    !Number.isInteger(input.semester_number) ||
    input.semester_number < 1 ||
    input.semester_number > 20
  ) {
    return fail("Semester number must be between 1 and 20.");
  }

  const { data, error } = await sb
    .from("semester_results")
    .insert({ ...input, profile_id: uid })
    .select("*")
    .single();

  if (error) return fail(error.message);
  return ok(data as SemesterResult);
}

export async function updateSemesterResult(
  id: string,
  patch: Partial<SemesterResultInput>,
  client?: SupabaseClient
): Promise<DataResult<SemesterResult>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("semester_results")
    .update(patch)
    .eq("id", id)
    .eq("profile_id", uid)
    .select("*")
    .single();

  if (error) return fail(error.message);
  return ok(data as SemesterResult);
}

/** Deletes a semester result. Its course_results cascade-delete. */
export async function deleteSemesterResult(
  id: string,
  client?: SupabaseClient
): Promise<DataResult<{ id: string }>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { error } = await sb
    .from("semester_results")
    .delete()
    .eq("id", id)
    .eq("profile_id", uid);

  if (error) return fail(error.message);
  return ok({ id });
}

// ─── course_results ──────────────────────────────────────────────────────────

export interface CourseResultInput {
  semester_result_id: string;
  /** At least one of curriculum_course_id / course_code is required. */
  curriculum_course_id?: string | null;
  course_code?: string | null;
  course_title?: string | null;
  credits?: number | null;
  grade?: string | null;
  grade_point?: number | null;
  total_marks?: number | null;
  result_status?: ResultStatus;
  entry_source?: EntrySource;
  result_type?: ResultType;
  attempt_number?: number;
  is_current_attempt?: boolean;
}

export async function listCourseResults(
  semesterResultId: string,
  client?: SupabaseClient
): Promise<DataResult<CourseResult[]>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("course_results")
    .select("*")
    .eq("semester_result_id", semesterResultId)
    .eq("profile_id", uid)
    .order("created_at", { ascending: true });

  if (error) return fail(error.message);
  return ok((data ?? []) as CourseResult[]);
}

/** All course results for the student across every semester. */
export async function listCourseResultsForProfile(
  client?: SupabaseClient
): Promise<DataResult<CourseResult[]>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("course_results")
    .select("*")
    .eq("profile_id", uid)
    .order("created_at", { ascending: true });

  if (error) return fail(error.message);
  return ok((data ?? []) as CourseResult[]);
}

export async function createCourseResult(
  input: CourseResultInput,
  client?: SupabaseClient
): Promise<DataResult<CourseResult>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  // course_results_requires_identifier: a result must be identifiable.
  if (!input.course_code && !input.curriculum_course_id) {
    return fail("A course code or curriculum course is required.");
  }

  const { data, error } = await sb
    .from("course_results")
    .insert({ ...input, profile_id: uid })
    .select("*")
    .single();

  if (error) return fail(error.message);
  return ok(data as CourseResult);
}

export async function updateCourseResult(
  id: string,
  patch: Partial<CourseResultInput>,
  client?: SupabaseClient
): Promise<DataResult<CourseResult>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("course_results")
    .update(patch)
    .eq("id", id)
    .eq("profile_id", uid)
    .select("*")
    .single();

  if (error) return fail(error.message);
  return ok(data as CourseResult);
}

export async function deleteCourseResult(
  id: string,
  client?: SupabaseClient
): Promise<DataResult<{ id: string }>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { error } = await sb
    .from("course_results")
    .delete()
    .eq("id", id)
    .eq("profile_id", uid);

  if (error) return fail(error.message);
  return ok({ id });
}
