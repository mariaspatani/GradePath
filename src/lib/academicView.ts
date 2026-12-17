/**
 * src/lib/academicView.ts
 *
 * Mode-aware view model for the Academic module.
 *
 * The Academic UI never reads a student value directly from demoData.ts. It
 * reads from this view model, which is produced in exactly one of two ways:
 *
 *   DEMO MODE → buildDemoAcademicData()      (static sample dataset only)
 *   REAL MODE → fetchRealAcademicData()      (authenticated student's records)
 *
 * Real mode reads exclusively from the shared Supabase data-access layer
 * (src/lib/data), which is RLS-scoped to the signed-in student. It is never
 * allowed to fall back to demoData.ts.
 */

import {
  SEMESTERS,
  PROJ_SGPA,
  PROJ_CREDITS,
  REM_CREDITS,
  DEFAULT_TARGET,
  SUBJECT_RECORDS,
  CURRENT_SUBJECTS,
  DONE_CREDITS,
  DONE_POINTS,
  CURRENT_CGPA,
} from "@/lib/demoData";
import {
  getProfile,
  getAcademicProfile,
  listSemesterResults,
  listCourseResultsForProfile,
} from "@/lib/data";
import type {
  CourseResult,
  SemesterResult,
  StudentAcademicProfile,
} from "@/lib/database.types";
import type {
  SemesterRecord,
  SubjectRecord,
  CurrentSubject,
} from "@/lib/types";

/**
 * Everything the Academic pages need, normalised so a component never has to
 * know which mode produced it. `null` always means "no real value available"
 * (never a demo stand-in).
 */
export interface AcademicData {
  loading: boolean;
  error: string | null;
  /** Real mode: the student has no academic records yet (empty state). */
  isEmpty: boolean;
  studentName: string | null;
  programme: string | null;
  university: string | null;
  admissionYear: number | null;
  currentSemester: number | null;
  totalProgrammeCredits: number | null;
  /** Verified semester records, ascending by semester number. */
  semesters: SemesterRecord[];
  /** Verified subject-wise records across all semesters. */
  subjectRecords: SubjectRecord[];
  /** Subjects registered for the current (in-progress) semester. */
  currentSubjects: CurrentSubject[];
  /** Goal target CGPA. Not stored in the schema → null in real mode. */
  targetCgpa: number | null;
  /** Projected next-semester SGPA. Only demo has a projection → null in real. */
  projSgpa: number | null;
  projCredits: number;
  remCredits: number;
  // ── verified aggregates ──────────────────────────────────────────────────
  doneCredits: number;
  donePoints: number;
  currentCgpa: number | null;
  latestSgpa: number | null;
  latestSem: number | null;
}

const sum = (xs: number[]): number => xs.reduce((a, b) => a + b, 0);

/** The neutral/empty view — used before real data loads and when no records. */
export function emptyAcademicData(
  loading: boolean,
  studentName: string | null = null
): AcademicData {
  return {
    loading,
    error: null,
    isEmpty: true,
    studentName,
    programme: null,
    university: null,
    admissionYear: null,
    currentSemester: null,
    totalProgrammeCredits: null,
    semesters: [],
    subjectRecords: [],
    currentSubjects: [],
    targetCgpa: null,
    projSgpa: null,
    projCredits: 0,
    remCredits: 0,
    doneCredits: 0,
    donePoints: 0,
    currentCgpa: null,
    latestSgpa: null,
    latestSem: null,
  };
}

/** DEMO MODE — sample dataset, unchanged from demoData.ts. */
export function buildDemoAcademicData(): AcademicData {
  const last = SEMESTERS[SEMESTERS.length - 1];
  return {
    loading: false,
    error: null,
    isEmpty: false,
    studentName: "Anjali",
    programme: "B.Tech Computer Science & Engineering",
    university: "APJ Abdul Kalam Technological University (KTU)",
    admissionYear: 2019,
    currentSemester: 6,
    totalProgrammeCredits: 180,
    semesters: SEMESTERS,
    subjectRecords: SUBJECT_RECORDS,
    currentSubjects: CURRENT_SUBJECTS,
    targetCgpa: DEFAULT_TARGET,
    projSgpa: PROJ_SGPA,
    projCredits: PROJ_CREDITS,
    remCredits: REM_CREDITS,
    doneCredits: DONE_CREDITS,
    donePoints: DONE_POINTS,
    currentCgpa: CURRENT_CGPA,
    latestSgpa: last.sgpa,
    latestSem: last.sem,
  };
}

interface DeriveInput {
  studentName: string | null;
  academic: StudentAcademicProfile | null;
  results: SemesterResult[];
  courses: CourseResult[];
}

/**
 * Builds the real-mode view from the student's own records. Never consults
 * demoData; anything not present in the database is reported as null.
 */
function deriveRealAcademicData({
  studentName,
  academic,
  results,
  courses,
}: DeriveInput): AcademicData {
  const coursesBySemester = new Map<string, CourseResult[]>();
  for (const c of courses) {
    const list = coursesBySemester.get(c.semester_result_id) ?? [];
    list.push(c);
    coursesBySemester.set(c.semester_result_id, list);
  }
  const semOf = new Map(results.map((r) => [r.id, r.semester_number]));

  // ── Verified semesters (credit-weighted SGPA) ─────────────────────────────
  const verified = results.filter((r) => r.result_type === "verified");
  const semesters: SemesterRecord[] = [];
  for (const r of verified) {
    const crs = coursesBySemester.get(r.id) ?? [];
    const credits = r.total_credits_direct ?? sum(crs.map((c) => c.credits ?? 0));
    let sgpa = r.sgpa_direct;
    if (sgpa == null && credits > 0) {
      const points = sum(crs.map((c) => (c.grade_point ?? 0) * (c.credits ?? 0)));
      sgpa = points / credits;
    }
    if (sgpa == null || credits <= 0) continue;
    semesters.push({ sem: r.semester_number, sgpa, credits });
  }
  semesters.sort((a, b) => a.sem - b.sem);

  const verifiedIds = new Set(verified.map((r) => r.id));

  // ── Verified subject records ──────────────────────────────────────────────
  const subjectRecords: SubjectRecord[] = courses
    .filter((c) => verifiedIds.has(c.semester_result_id))
    .map((c) => ({
      code: c.course_code ?? "—",
      name: c.course_title ?? c.course_code ?? "Course",
      credits: c.credits ?? 0,
      grade: c.grade ?? "—",
      gradePoint: c.grade_point ?? 0,
      sem: semOf.get(c.semester_result_id) ?? 0,
      type: "theory" as const,
    }));

  // ── Current-semester subjects (projected/draft results) ───────────────────
  const currentSemester = academic?.current_semester ?? null;
  const currentSubjects: CurrentSubject[] = [];
  for (const r of results) {
    if (r.result_type === "verified") continue;
    if (currentSemester != null && r.semester_number !== currentSemester) continue;
    for (const c of coursesBySemester.get(r.id) ?? []) {
      currentSubjects.push({
        code: c.course_code ?? "—",
        name: c.course_title ?? c.course_code ?? "Course",
        credits: c.credits ?? 0,
        type: "theory",
        internalMark: null,
        assignmentMark: null,
        series1: null,
        series2: null,
        expectedExternal: null,
      });
    }
  }

  // ── Aggregates ────────────────────────────────────────────────────────────
  const doneCredits = sum(semesters.map((s) => s.credits));
  const donePoints = sum(semesters.map((s) => s.sgpa * s.credits));
  const currentCgpa = doneCredits > 0 ? donePoints / doneCredits : null;
  const latest = semesters[semesters.length - 1] ?? null;
  const isEmpty =
    semesters.length === 0 &&
    subjectRecords.length === 0 &&
    currentSubjects.length === 0;

  return {
    loading: false,
    error: null,
    isEmpty,
    studentName,
    programme: null,
    university: null,
    admissionYear: academic?.admission_year ?? null,
    currentSemester,
    totalProgrammeCredits: null,
    semesters,
    subjectRecords,
    currentSubjects,
    targetCgpa: null,
    projSgpa: null,
    projCredits: 0,
    remCredits: 0,
    doneCredits,
    donePoints,
    currentCgpa,
    latestSgpa: latest?.sgpa ?? null,
    latestSem: latest?.sem ?? null,
  };
}

/**
 * REAL MODE — reads the authenticated student's profile and academic records
 * via the shared data-access layer. `fallbackName` (e.g. the auth display
 * name) is used only if no profile row is available.
 */
export async function fetchRealAcademicData(
  fallbackName: string | null
): Promise<AcademicData> {
  const [profileRes, academicRes, resultsRes, coursesRes] = await Promise.all([
    getProfile(),
    getAcademicProfile(),
    listSemesterResults(),
    listCourseResultsForProfile(),
  ]);

  // A failed results/courses read is a real error; surface it (don't fake data).
  if (resultsRes.error || coursesRes.error) {
    return {
      ...emptyAcademicData(false, fallbackName),
      isEmpty: false,
      error: resultsRes.error ?? coursesRes.error,
    };
  }

  // A missing profile row or active academic profile is not an error — a
  // freshly-registered account legitimately has neither.
  const profile = profileRes.error ? null : profileRes.data;
  const academic = academicRes.error ? null : academicRes.data;

  return deriveRealAcademicData({
    studentName: profile?.display_name ?? fallbackName,
    academic,
    results: resultsRes.data ?? [],
    courses: coursesRes.data ?? [],
  });
}
