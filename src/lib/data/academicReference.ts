/**
 * src/lib/data/academicReference.ts
 *
 * Read-only access to the university-level academic configuration tables:
 * universities, programmes, departments, regulations, curriculum_versions,
 * semesters, courses, curriculum_courses, assessment schemes/components,
 * grading schemes/grade bands, and academic rule sets.
 *
 * These tables are admin-managed and read-only for students (RLS policies in
 * supabase/migrations/20250101000005_rls_policies.sql). Only published
 * regulations/curricula/schemes are visible to authenticated students, so a
 * not-yet-configured database legitimately returns empty lists — this is not an
 * error.
 *
 * No writes live here: curriculum/regulation data is verified and published by
 * admins, never authored by students.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AcademicRuleSet,
  AssessmentComponent,
  AssessmentScheme,
  Course,
  CourseCategory,
  CurriculumCourse,
  CurriculumVersion,
  Department,
  GradePoint,
  GradingScheme,
  Programme,
  Regulation,
  Semester,
  University,
} from "@/lib/database.types";
import { resolveClient, ok, fail, type DataResult } from "./shared";

/** A curriculum course joined with its catalogue course and semester. */
export interface CurriculumCourseWithMeta extends CurriculumCourse {
  course: Course;
  semester: Semester;
}

// ─── Universities, programmes, departments ───────────────────────────────────

export async function listUniversities(
  client?: SupabaseClient
): Promise<DataResult<University[]>> {
  const sb = resolveClient(client);
  const { data, error } = await sb
    .from("universities")
    .select("*")
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) return fail(error.message);
  return ok((data ?? []) as University[]);
}

export async function listProgrammes(
  universityId?: string,
  client?: SupabaseClient
): Promise<DataResult<Programme[]>> {
  const sb = resolveClient(client);
  let query = sb.from("programmes").select("*").eq("is_active", true);
  if (universityId) query = query.eq("university_id", universityId);

  const { data, error } = await query.order("name", { ascending: true });
  if (error) return fail(error.message);
  return ok((data ?? []) as Programme[]);
}

export async function listDepartments(
  universityId?: string,
  client?: SupabaseClient
): Promise<DataResult<Department[]>> {
  const sb = resolveClient(client);
  let query = sb.from("departments").select("*").eq("is_active", true);
  if (universityId) query = query.eq("university_id", universityId);

  const { data, error } = await query.order("name", { ascending: true });
  if (error) return fail(error.message);
  return ok((data ?? []) as Department[]);
}

// ─── Regulations & curricula ─────────────────────────────────────────────────

/** Published regulations only (RLS also enforces this). */
export async function listRegulations(
  universityId?: string,
  client?: SupabaseClient
): Promise<DataResult<Regulation[]>> {
  const sb = resolveClient(client);
  let query = sb.from("regulations").select("*").eq("status", "published");
  if (universityId) query = query.eq("university_id", universityId);

  const { data, error } = await query.order("code", { ascending: true });
  if (error) return fail(error.message);
  return ok((data ?? []) as Regulation[]);
}

export interface CurriculumVersionFilter {
  regulationId?: string;
  programmeId?: string;
  departmentId?: string;
  batchYear?: number;
}

/** Published curriculum versions only (RLS also enforces this). */
export async function listCurriculumVersions(
  filter: CurriculumVersionFilter = {},
  client?: SupabaseClient
): Promise<DataResult<CurriculumVersion[]>> {
  const sb = resolveClient(client);
  let query = sb
    .from("curriculum_versions")
    .select("*")
    .eq("status", "published");

  if (filter.regulationId) query = query.eq("regulation_id", filter.regulationId);
  if (filter.programmeId) query = query.eq("programme_id", filter.programmeId);
  if (filter.departmentId) query = query.eq("department_id", filter.departmentId);
  if (filter.batchYear) query = query.eq("batch_year", filter.batchYear);

  const { data, error } = await query
    .order("batch_year", { ascending: false })
    .order("version", { ascending: false });

  if (error) return fail(error.message);
  return ok((data ?? []) as CurriculumVersion[]);
}

// ─── Semesters & courses ─────────────────────────────────────────────────────

export async function listSemesters(
  client?: SupabaseClient
): Promise<DataResult<Semester[]>> {
  const sb = resolveClient(client);
  const { data, error } = await sb
    .from("semesters")
    .select("*")
    .order("number", { ascending: true });

  if (error) return fail(error.message);
  return ok((data ?? []) as Semester[]);
}

export async function listCourses(
  category?: CourseCategory,
  client?: SupabaseClient
): Promise<DataResult<Course[]>> {
  const sb = resolveClient(client);
  let query = sb.from("courses").select("*");
  if (category) query = query.eq("category", category);

  const { data, error } = await query.order("code", { ascending: true });
  if (error) return fail(error.message);
  return ok((data ?? []) as Course[]);
}

// ─── Curriculum courses (course load for a semester) ─────────────────────────

export interface CurriculumCoursesFilter {
  curriculumVersionId: string;
  semesterId?: string;
}

/**
 * Loads the courses for a curriculum version, optionally narrowed to one
 * semester, each joined with its catalogue course and semester label.
 */
export async function listCurriculumCourses(
  filter: CurriculumCoursesFilter,
  client?: SupabaseClient
): Promise<DataResult<CurriculumCourseWithMeta[]>> {
  const sb = resolveClient(client);
  let query = sb
    .from("curriculum_courses")
    .select("*, course:courses(*), semester:semesters(*)")
    .eq("curriculum_version_id", filter.curriculumVersionId);

  if (filter.semesterId) query = query.eq("semester_id", filter.semesterId);

  const { data, error } = await query.order("display_order", { ascending: true });
  if (error) return fail(error.message);
  return ok((data ?? []) as CurriculumCourseWithMeta[]);
}

// ─── Assessment schemes & components ─────────────────────────────────────────

export async function getAssessmentScheme(
  id: string,
  client?: SupabaseClient
): Promise<DataResult<AssessmentScheme>> {
  const sb = resolveClient(client);
  const { data, error } = await sb
    .from("assessment_schemes")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) return fail(error.message);
  if (!data) return fail("Assessment scheme not found.");
  return ok(data as AssessmentScheme);
}

export async function listAssessmentComponents(
  assessmentSchemeId: string,
  client?: SupabaseClient
): Promise<DataResult<AssessmentComponent[]>> {
  const sb = resolveClient(client);
  const { data, error } = await sb
    .from("assessment_components")
    .select("*")
    .eq("assessment_scheme_id", assessmentSchemeId)
    .order("display_order", { ascending: true });

  if (error) return fail(error.message);
  return ok((data ?? []) as AssessmentComponent[]);
}

// ─── Grading schemes & grade bands ───────────────────────────────────────────

export async function getGradingScheme(
  id: string,
  client?: SupabaseClient
): Promise<DataResult<GradingScheme>> {
  const sb = resolveClient(client);
  const { data, error } = await sb
    .from("grading_schemes")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) return fail(error.message);
  if (!data) return fail("Grading scheme not found.");
  return ok(data as GradingScheme);
}

export async function listGradePoints(
  gradingSchemeId: string,
  client?: SupabaseClient
): Promise<DataResult<GradePoint[]>> {
  const sb = resolveClient(client);
  const { data, error } = await sb
    .from("grade_points")
    .select("*")
    .eq("grading_scheme_id", gradingSchemeId)
    .order("display_order", { ascending: true });

  if (error) return fail(error.message);
  return ok((data ?? []) as GradePoint[]);
}

// ─── Academic rule sets ──────────────────────────────────────────────────────

export async function listAcademicRuleSets(
  regulationId?: string,
  client?: SupabaseClient
): Promise<DataResult<AcademicRuleSet[]>> {
  const sb = resolveClient(client);
  let query = sb.from("academic_rule_sets").select("*").eq("status", "published");
  if (regulationId) query = query.eq("regulation_id", regulationId);

  const { data, error } = await query.order("version", { ascending: false });
  if (error) return fail(error.message);
  return ok((data ?? []) as AcademicRuleSet[]);
}
