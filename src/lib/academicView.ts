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
  listCurrentMarksForProfile,
  listSemesters,
  listCurriculumCourses,
  type CurriculumCourseWithMeta,
} from "@/lib/data";
import type {
  CourseResult,
  CurrentMark,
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
  college: string | null;
  department: string | null;
  regulation: string | null;
  admissionYear: number | null;
  currentSemester: number | null;
  curriculumVersionId: string | null;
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
    college: null,
    department: null,
    regulation: null,
    admissionYear: null,
    currentSemester: null,
    curriculumVersionId: null,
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
    college: "College of Engineering Trivandrum",
    department: "Computer Science & Engineering",
    regulation: "2019 Scheme",
    admissionYear: 2019,
    currentSemester: 6,
    curriculumVersionId: null,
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
  marks: CurrentMark[];
  curriculumCourses: CurriculumCourseWithMeta[];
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
  marks,
  curriculumCourses,
}: DeriveInput): AcademicData {
  const currentSemester = academic?.current_semester ?? null;

  const coursesBySemester = new Map<string, CourseResult[]>();
  for (const c of courses) {
    const list = coursesBySemester.get(c.semester_result_id) ?? [];
    list.push(c);
    coursesBySemester.set(c.semester_result_id, list);
  }
  const semOf = new Map(results.map((r) => [r.id, r.semester_number]));

  // ── Verified semesters preceding currentSemester ──────────────────────────
  const verified = results.filter(
    (r) =>
      r.result_type === "verified" &&
      (currentSemester == null || r.semester_number < currentSemester)
  );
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

  // ── Current-semester subjects (projected/draft results + curriculum) ──────
  const marksByCourse = new Map<string, CurrentMark[]>();
  for (const m of marks) {
    const arr = marksByCourse.get(m.course_result_id) ?? [];
    arr.push(m);
    marksByCourse.set(m.course_result_id, arr);
  }

  const currentSubjects: CurrentSubject[] = [];
  const seenCodes = new Set<string>();

  if (currentSemester != null) {
    for (const r of results) {
      if (r.result_type === "verified") continue;
      if (r.semester_number !== currentSemester) continue;
      for (const c of coursesBySemester.get(r.id) ?? []) {
        const cMarks = marksByCourse.get(c.id) ?? [];
        const findMark = (code: string, entryType?: "actual" | "expected") =>
          cMarks.find(
            (m) =>
              m.component_code === code &&
              (!entryType || m.entry_type === entryType)
          );
        const internal = findMark("INTERNAL", "actual");
        const assignment = findMark("ASSIGNMENT", "actual");
        const series1 = findMark("SERIES_1", "actual");
        const series2 = findMark("SERIES_2", "actual");
        const attendance = findMark("ATTENDANCE", "actual");
        const external = findMark("EXTERNAL", "expected");

        const code = c.course_code ?? "—";
        seenCodes.add(code.toLowerCase());

        const extraComponents = cMarks
          .filter((m) => m.entry_type === "actual" && m.component_code)
          .map((m) => ({
            category: "Other" as const,
            componentName: m.notes || m.component_code || "Assessment",
            componentCode: m.component_code!,
            maximumMarks: m.maximum_marks,
            marksObtained: m.marks_obtained,
            status: "present" as const,
          }));

        const cr = c.credits ?? 0;
        const internalMax = internal?.maximum_marks ?? 50;
        const derivedExternalMax = Math.max(0, 100 - internalMax);
        const externalMax = external?.maximum_marks ?? derivedExternalMax;

        currentSubjects.push({
          id: c.id,
          code,
          name: c.course_title ?? c.course_code ?? "Course",
          credits: cr,
          creditsConfirmed: cr > 0,
          creditSource: cr > 0 ? "manual" : "missing",
          type: "theory",
          internalMark: internal?.marks_obtained ?? null,
          internalMax,
          assignmentMark: assignment?.marks_obtained ?? null,
          assignmentMax: assignment?.maximum_marks ?? 10,
          series1: series1?.marks_obtained ?? null,
          series1Max: series1?.maximum_marks ?? 30,
          series2: series2?.marks_obtained ?? null,
          series2Max: series2?.maximum_marks ?? 30,
          attendanceMark: attendance?.marks_obtained ?? null,
          attendanceMax: attendance?.maximum_marks ?? 10,
          expectedExternal: external?.marks_obtained ?? null,
          externalMax,
          externalPassMin: Math.round(externalMax * 0.4),
          components: extraComponents,
        });
      }
    }

    // Merge curriculum courses for currentSemester that aren't yet in course_results
    for (const cc of curriculumCourses) {
      const code = cc.course?.code ?? "";
      if (!code || seenCodes.has(code.toLowerCase())) continue;
      seenCodes.add(code.toLowerCase());
      const cat = cc.category_override ?? cc.course?.category ?? "theory";
      const subType: CurrentSubject["type"] =
        cat === "lab" ? "lab" : cat === "project" ? "project" : "theory";
      currentSubjects.push({
        code,
        name: cc.course?.title ?? code,
        credits: cc.credits,
        creditsConfirmed: cc.credits > 0,
        creditSource: "curriculum",
        type: subType,
        internalMark: null,
        internalMax: 50,
        assignmentMark: null,
        assignmentMax: 10,
        series1: null,
        series1Max: 30,
        series2: null,
        series2Max: 30,
        attendanceMark: null,
        attendanceMax: 10,
        expectedExternal: null,
        externalMax: 50,
        externalPassMin: 20,
        components: [],
      });
    }
  }

  // ── Aggregates ────────────────────────────────────────────────────────────
  const doneCredits = sum(semesters.map((s) => s.credits));
  const donePoints = sum(semesters.map((s) => s.sgpa * s.credits));
  const currentCgpa = doneCredits > 0 ? donePoints / doneCredits : null;
  const latest = semesters[semesters.length - 1] ?? null;
  const totalProgrammeCredits = academic?.total_credits ?? null;
  const projCredits = sum(currentSubjects.map((s) => s.credits));
  const remCredits =
    totalProgrammeCredits != null
      ? Math.max(totalProgrammeCredits - doneCredits - projCredits, 0)
      : 0;
  const isEmpty =
    semesters.length === 0 &&
    subjectRecords.length === 0 &&
    currentSubjects.length === 0 &&
    !academic;

  return {
    loading: false,
    error: null,
    isEmpty,
    studentName,
    programme: academic?.programme_name ?? null,
    university: academic?.university_name ?? null,
    college: academic?.college_name ?? null,
    department: academic?.department_name ?? null,
    regulation: academic?.regulation_name ?? null,
    admissionYear: academic?.admission_year ?? null,
    currentSemester,
    curriculumVersionId: academic?.curriculum_version_id ?? null,
    totalProgrammeCredits,
    semesters,
    subjectRecords,
    currentSubjects,
    targetCgpa: academic?.target_cgpa ?? null,
    projSgpa: null,
    projCredits,
    remCredits,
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
  const [profileRes, academicRes, resultsRes, coursesRes, marksRes] = await Promise.all([
    getProfile(),
    getAcademicProfile(),
    listSemesterResults(),
    listCourseResultsForProfile(),
    listCurrentMarksForProfile(),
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

  let curriculumCourses: CurriculumCourseWithMeta[] = [];
  if (academic?.curriculum_version_id && academic.current_semester) {
    const semListRes = await listSemesters();
    const semRow = semListRes.data?.find(
      (s) => s.number === academic.current_semester
    );
    if (semRow) {
      const ccRes = await listCurriculumCourses({
        curriculumVersionId: academic.curriculum_version_id,
        semesterId: semRow.id,
      });
      if (ccRes.data) curriculumCourses = ccRes.data;
    }
  }

  return deriveRealAcademicData({
    studentName: profile?.display_name ?? fallbackName,
    academic,
    results: resultsRes.data ?? [],
    courses: coursesRes.data ?? [],
    marks: marksRes.error ? [] : marksRes.data ?? [],
    curriculumCourses,
  });
}
