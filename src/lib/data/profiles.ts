/**
 * src/lib/data/profiles.ts
 *
 * Data access for:
 *   • profiles                  — one row per auth user (created by the
 *                                 on_auth_user_created trigger at signup)
 *   • student_academic_profiles — links a student to a curriculum version;
 *                                 at most one is_active row per student.
 *
 * See supabase/migrations/20250101000003_student_data_tables.sql and
 * 20250101000005_rls_policies.sql. All writes are scoped to the signed-in
 * student by RLS.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Profile, StudentAcademicProfile } from "@/lib/database.types";
import { resolveClient, currentUserId, ok, fail, type DataResult } from "./shared";

/** Fields a student supplies when choosing (or changing) their academic setup. */
export interface AcademicProfileInput {
  curriculum_version_id: string | null;
  admission_year: number;
  current_semester: number;
  university_name?: string | null;
  college_name?: string | null;
  programme_name?: string | null;
  department_name?: string | null;
  regulation_name?: string | null;
  total_credits?: number | null;
  target_cgpa?: number | null;
}

// ─── profiles ─────────────────────────────────────────────────────────────────

/** Reads the signed-in student's profile row. */
export async function getProfile(
  client?: SupabaseClient
): Promise<DataResult<Profile>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("profiles")
    .select("*")
    .eq("id", uid)
    .maybeSingle();

  if (error) return fail(error.message);
  if (!data) return fail("Profile not found.");
  return ok(data as Profile);
}

/** Updates the signed-in student's profile (display_name / avatar_url only). */
export async function updateProfile(
  patch: { display_name?: string | null; avatar_url?: string | null },
  client?: SupabaseClient
): Promise<DataResult<Profile>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("profiles")
    .update(patch)
    .eq("id", uid)
    .select("*")
    .single();

  if (error) return fail(error.message);
  return ok(data as Profile);
}

// ─── student_academic_profiles ────────────────────────────────────────────────

/** Reads the student's single active academic profile, if one exists. */
export async function getAcademicProfile(
  client?: SupabaseClient
): Promise<DataResult<StudentAcademicProfile>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("student_academic_profiles")
    .select("*")
    .eq("profile_id", uid)
    .eq("is_active", true)
    .maybeSingle();

  if (error) return fail(error.message);
  if (!data) return fail("No active academic profile.");
  return ok(data as StudentAcademicProfile);
}

/** Lists every academic profile the student has ever created (newest first). */
export async function listAcademicProfiles(
  client?: SupabaseClient
): Promise<DataResult<StudentAcademicProfile[]>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("student_academic_profiles")
    .select("*")
    .eq("profile_id", uid)
    .order("created_at", { ascending: false });

  if (error) return fail(error.message);
  return ok((data ?? []) as StudentAcademicProfile[]);
}

/**
 * Creates a new active academic profile, deactivating any existing active row
 * first (the schema allows at most one is_active = true row per student).
 */
export async function createAcademicProfile(
  input: AcademicProfileInput,
  client?: SupabaseClient
): Promise<DataResult<StudentAcademicProfile>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  if (
    !Number.isInteger(input.admission_year) ||
    input.admission_year < 1990 ||
    input.admission_year > 2100
  ) {
    return fail("Admission year must be between 1990 and 2100.");
  }
  if (
    !Number.isInteger(input.current_semester) ||
    input.current_semester < 1 ||
    input.current_semester > 20
  ) {
    return fail("Current semester must be between 1 and 20.");
  }

  const { error: deactivateError } = await sb
    .from("student_academic_profiles")
    .update({ is_active: false })
    .eq("profile_id", uid)
    .eq("is_active", true);

  if (deactivateError) return fail(deactivateError.message);

  const { data, error } = await sb
    .from("student_academic_profiles")
    .insert({
      profile_id: uid,
      curriculum_version_id: input.curriculum_version_id,
      admission_year: input.admission_year,
      current_semester: input.current_semester,
      university_name: input.university_name ?? null,
      college_name: input.college_name ?? null,
      programme_name: input.programme_name ?? null,
      department_name: input.department_name ?? null,
      regulation_name: input.regulation_name ?? null,
      total_credits: input.total_credits ?? null,
      target_cgpa: input.target_cgpa ?? null,
      is_active: true,
    })
    .select("*")
    .single();

  if (error) return fail(error.message);
  return ok(data as StudentAcademicProfile);
}

/** Updates a specific academic profile owned by the student. */
export async function updateAcademicProfile(
  id: string,
  patch: Partial<AcademicProfileInput> & { is_active?: boolean },
  client?: SupabaseClient
): Promise<DataResult<StudentAcademicProfile>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("student_academic_profiles")
    .update(patch)
    .eq("id", id)
    .eq("profile_id", uid)
    .select("*")
    .single();

  if (error) return fail(error.message);
  return ok(data as StudentAcademicProfile);
}

/** Marks an academic profile inactive (frees the one-active-row slot). */
export async function deactivateAcademicProfile(
  id: string,
  client?: SupabaseClient
): Promise<DataResult<StudentAcademicProfile>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("student_academic_profiles")
    .update({ is_active: false })
    .eq("id", id)
    .eq("profile_id", uid)
    .select("*")
    .single();

  if (error) return fail(error.message);
  return ok(data as StudentAcademicProfile);
}
