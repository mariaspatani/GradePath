/**
 * src/lib/academicPrediction.ts
 *
 * Pure mathematical prediction and Target CGPA planning helpers for GradePath.
 * All outputs are explicitly labelled as estimates based on the student's
 * configured assessment scheme and grade boundaries.
 */

import type { CurrentSubject } from "./types";

export interface GradeBoundary {
  grade: string;
  gradePoint: number;
  minPct: number;
}

/**
 * Default 10-point engineering grade boundaries (e.g. KTU-style 10-point scale).
 * Used when no institution-specific grading_scheme is published in the database.
 */
export const DEFAULT_GRADE_BOUNDARIES: GradeBoundary[] = [
  { grade: "S",  gradePoint: 10, minPct: 90 },
  { grade: "A+", gradePoint: 9,  minPct: 85 },
  { grade: "A",  gradePoint: 8.5, minPct: 80 },
  { grade: "B+", gradePoint: 8,  minPct: 75 },
  { grade: "B",  gradePoint: 7.5, minPct: 70 },
  { grade: "C+", gradePoint: 7,  minPct: 65 },
  { grade: "C",  gradePoint: 6.5, minPct: 60 },
  { grade: "D",  gradePoint: 6,  minPct: 55 },
  { grade: "P",  gradePoint: 5.5, minPct: 50 },
  { grade: "F",  gradePoint: 0,  minPct: 0 },
];

export interface SubjectPrediction {
  code: string;
  name: string;
  credits: number;
  internalObtained: number;
  internalMax: number;
  internalProvisional: boolean;
  expectedExternal: number;
  externalMax: number;
  externalPassMin: number;
  totalObtained: number;
  totalMax: number;
  percentage: number;
  predictedGrade: string;
  predictedGradePoint: number;
  passesExternal: boolean;
}

export type PredictionStatus =
  | "predicted"
  | "pending-internal"
  | "pending-external"
  | "insufficient-data";

export interface SubjectEvaluation {
  code: string;
  name: string;
  credits: number;
  creditsConfirmed: boolean;
  creditSource: "curriculum" | "manual" | "missing";
  status: PredictionStatus;
  statusLabel: string;
  internalObtained: number | null;
  internalMax: number;
  internalProvisional: boolean;
  expectedExternal: number | null;
  externalMax: number;
  externalPassMin: number;
  totalObtained: number | null;
  totalMax: number;
  percentage: number | null;
  predictedGrade: string | null;
  predictedGradePoint: number | null;
  passesExternal: boolean | null;
}

/**
 * Resolves the subject's internal, external, and total maximum marks.
 * By default, Total = 100 and External Maximum = 100 - Internal Maximum
 * (e.g. Internal 40 -> External 60, Internal 50 -> External 50, Internal 60 -> External 40).
 */
export function resolveSubjectScale(sub: CurrentSubject): {
  internalMax: number;
  externalMax: number;
  totalMax: number;
  externalPassMin: number;
} {
  const internalMax = sub.internalMax != null && sub.internalMax > 0 ? sub.internalMax : 50;
  const externalMax =
    sub.externalMax != null && sub.externalMax > 0
      ? sub.externalMax
      : Math.max(0, 100 - internalMax);
  const totalMax = internalMax + externalMax;
  const externalPassMin =
    sub.externalPassMin != null && sub.externalPassMin >= 0
      ? sub.externalPassMin
      : Math.round(externalMax * 0.4);
  return { internalMax, externalMax, totalMax, externalPassMin };
}

export function deriveInternalAssessment(sub: CurrentSubject): {
  obtained: number;
  max: number;
  isProvisional: boolean;
} | null {
  const { internalMax } = resolveSubjectScale(sub);
  if (sub.internalMark != null) {
    return {
      obtained: Math.max(0, Math.min(sub.internalMark, internalMax)),
      max: internalMax,
      isProvisional: false,
    };
  }

  // Gather entered assessment components if explicit Internal Marks are not yet present
  const parts: Array<{ obtained: number; max: number }> = [];
  if (sub.series1 != null) {
    parts.push({ obtained: sub.series1, max: sub.series1Max ?? 30 });
  }
  if (sub.series2 != null) {
    parts.push({ obtained: sub.series2, max: sub.series2Max ?? 30 });
  }
  if (sub.assignmentMark != null) {
    parts.push({ obtained: sub.assignmentMark, max: sub.assignmentMax ?? 10 });
  }
  if (sub.attendanceMark != null) {
    parts.push({ obtained: sub.attendanceMark, max: sub.attendanceMax ?? 10 });
  }
  if (Array.isArray(sub.components)) {
    for (const c of sub.components) {
      if (c.marksObtained == null) continue;
      if (
        c.componentCode === "SERIES_1" ||
        c.componentCode === "SERIES_2" ||
        c.componentCode === "ASSIGNMENT" ||
        c.componentCode === "ATTENDANCE" ||
        c.componentCode === "INTERNAL"
      ) {
        continue;
      }
      parts.push({ obtained: c.marksObtained, max: c.maximumMarks ?? 50 });
    }
  }

  if (parts.length === 0) return null;

  const rawObtained = parts.reduce((a, p) => a + p.obtained, 0);
  const rawMax = parts.reduce((a, p) => a + p.max, 0);
  if (rawMax <= 0) return null;

  // Scale proportionally to configured internalMax and mark provisional
  const scaled = Number(((rawObtained / rawMax) * internalMax).toFixed(1));
  return {
    obtained: Math.max(0, Math.min(scaled, internalMax)),
    max: internalMax,
    isProvisional: true,
  };
}

export function gradeFromPercentage(
  pct: number,
  passesExternal = true,
  boundaries: GradeBoundary[] = DEFAULT_GRADE_BOUNDARIES
): GradeBoundary {
  if (!passesExternal) {
    return boundaries[boundaries.length - 1]; // F
  }
  for (const b of boundaries) {
    if (pct >= b.minPct) return b;
  }
  return boundaries[boundaries.length - 1];
}

export function evaluateSubjectPrediction(
  sub: CurrentSubject,
  boundaries: GradeBoundary[] = DEFAULT_GRADE_BOUNDARIES
): SubjectEvaluation {
  const { internalMax, externalMax, totalMax, externalPassMin } = resolveSubjectScale(sub);

  const internal = deriveInternalAssessment(sub);
  const hasExternal = sub.expectedExternal != null;

  let status: PredictionStatus = "predicted";
  let statusLabel = "Predicted";

  if (!internal && !hasExternal) {
    status = "insufficient-data";
    statusLabel = "Pending marks";
  } else if (!internal) {
    status = "pending-internal";
    statusLabel = "Pending internal marks";
  } else if (!hasExternal) {
    status = "pending-external";
    statusLabel = "Pending expected external";
  }

  if (status !== "predicted" || !internal || sub.expectedExternal == null) {
    return {
      code: sub.code,
      name: sub.name,
      credits: sub.credits,
      creditsConfirmed: sub.creditsConfirmed ?? sub.credits > 0,
      creditSource: sub.creditSource ?? (sub.credits > 0 ? "manual" : "missing"),
      status,
      statusLabel,
      internalObtained: internal?.obtained ?? null,
      internalMax,
      internalProvisional: internal?.isProvisional ?? false,
      expectedExternal: sub.expectedExternal,
      externalMax,
      externalPassMin,
      totalObtained: null,
      totalMax,
      percentage: null,
      predictedGrade: null,
      predictedGradePoint: null,
      passesExternal: null,
    };
  }

  const expectedExternal = Math.max(0, Math.min(sub.expectedExternal, externalMax));
  const totalObtained = Number((internal.obtained + expectedExternal).toFixed(1));
  const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
  const passesExternal = expectedExternal >= externalPassMin;
  const band = gradeFromPercentage(percentage, passesExternal, boundaries);

  return {
    code: sub.code,
    name: sub.name,
    credits: sub.credits,
    creditsConfirmed: sub.creditsConfirmed ?? sub.credits > 0,
    creditSource: sub.creditSource ?? (sub.credits > 0 ? "manual" : "missing"),
    status: "predicted",
    statusLabel: internal.isProvisional ? "Provisional" : "Predicted",
    internalObtained: internal.obtained,
    internalMax,
    internalProvisional: internal.isProvisional,
    expectedExternal,
    externalMax,
    externalPassMin,
    totalObtained,
    totalMax,
    percentage,
    predictedGrade: band.grade,
    predictedGradePoint: band.gradePoint,
    passesExternal,
  };
}

export function predictSubjectOutcome(
  sub: CurrentSubject,
  boundaries: GradeBoundary[] = DEFAULT_GRADE_BOUNDARIES
): SubjectPrediction | null {
  const ev = evaluateSubjectPrediction(sub, boundaries);
  if (
    ev.status !== "predicted" ||
    ev.internalObtained == null ||
    ev.expectedExternal == null ||
    ev.totalObtained == null ||
    ev.percentage == null ||
    ev.predictedGrade == null ||
    ev.predictedGradePoint == null ||
    ev.passesExternal == null
  ) {
    return null;
  }
  return {
    code: ev.code,
    name: ev.name,
    credits: ev.credits,
    internalObtained: ev.internalObtained,
    internalMax: ev.internalMax,
    internalProvisional: ev.internalProvisional,
    expectedExternal: ev.expectedExternal,
    externalMax: ev.externalMax,
    externalPassMin: ev.externalPassMin,
    totalObtained: ev.totalObtained,
    totalMax: ev.totalMax,
    percentage: ev.percentage,
    predictedGrade: ev.predictedGrade,
    predictedGradePoint: ev.predictedGradePoint,
    passesExternal: ev.passesExternal,
  };
}

export function predictSemesterSgpa(
  subjects: CurrentSubject[],
  boundaries: GradeBoundary[] = DEFAULT_GRADE_BOUNDARIES
): {
  sgpa: number | null;
  isComplete: boolean;
  totalCredits: number;
  predictedCredits: number;
  predictedCount: number;
  totalSubjects: number;
  predictions: SubjectPrediction[];
  evaluations: SubjectEvaluation[];
} {
  const evaluations = subjects.map((s) => evaluateSubjectPrediction(s, boundaries));
  const predictions: SubjectPrediction[] = [];
  let totalCredits = 0;
  let predictedCredits = 0;
  let points = 0;

  for (let i = 0; i < subjects.length; i++) {
    const s = subjects[i];
    totalCredits += s.credits;
    const pred = predictSubjectOutcome(s, boundaries);
    if (!pred) continue;
    predictions.push(pred);
    predictedCredits += s.credits;
    points += s.credits * pred.predictedGradePoint;
  }

  const isComplete =
    subjects.length > 0 &&
    predictions.length === subjects.length &&
    totalCredits > 0 &&
    subjects.every((s) => s.credits > 0);

  return {
    sgpa: isComplete ? points / totalCredits : null,
    isComplete,
    totalCredits,
    predictedCredits,
    predictedCount: predictions.length,
    totalSubjects: subjects.length,
    predictions,
    evaluations,
  };
}

export interface SubjectTargetRequirement {
  code: string;
  name: string;
  credits: number;
  internalObtained: number | null;
  internalMax: number;
  externalMax: number;
  externalPassMin: number;
  requiredGrade: string;
  requiredGradePoint: number;
  requiredTotalMarks: number;
  requiredExternalMarks: number | null;
  achievable: boolean;
  explanation: string;
  /** How many more external marks are needed to reach the next grade boundary above requiredGrade */
  marksToNextGrade: number | null;
  nextGrade: string | null;
}

export interface TargetPlanResult {
  targetCgpa: number;
  doneCredits: number;
  currentSemCredits: number;
  futureCredits: number;
  totalRemainingCredits: number;
  requiredSgpa: number | null;
  isAchievable: boolean;
  isAlreadySecured: boolean;
  maxPossibleCgpa: number | null;
  reason: string;
  subjectRequirements: SubjectTargetRequirement[];
  recommendations: Array<{
    title: string;
    detail: string;
    reason: string;
    priority: "high" | "medium" | "low";
  }>;
}

export function computeTargetPlan(input: {
  targetCgpa: number;
  doneCredits: number;
  donePoints: number;
  currentSubjects: CurrentSubject[];
  futureCredits: number;
  boundaries?: GradeBoundary[];
}): TargetPlanResult {
  const boundaries = input.boundaries ?? DEFAULT_GRADE_BOUNDARIES;
  const currentSemCredits = input.currentSubjects.reduce((a, s) => a + s.credits, 0);
  const totalRemainingCredits = currentSemCredits + Math.max(0, input.futureCredits);
  const totalCredits = input.doneCredits + totalRemainingCredits;

  if (totalRemainingCredits <= 0) {
    return {
      targetCgpa: input.targetCgpa,
      doneCredits: input.doneCredits,
      currentSemCredits,
      futureCredits: input.futureCredits,
      totalRemainingCredits: 0,
      requiredSgpa: null,
      isAchievable: false,
      isAlreadySecured: false,
      maxPossibleCgpa: input.doneCredits > 0 ? input.donePoints / input.doneCredits : null,
      reason:
        "Add your current semester subjects or future remaining credits to calculate required marks.",
      subjectRequirements: [],
      recommendations: [],
    };
  }

  const maxPossibleCgpa =
    totalCredits > 0
      ? (input.donePoints + totalRemainingCredits * 10) / totalCredits
      : null;

  const requiredSgpa =
    (input.targetCgpa * totalCredits - input.donePoints) / totalRemainingCredits;

  const isAlreadySecured = requiredSgpa <= 0;
  const isAchievable = requiredSgpa <= 10;

  let reason = "";
  if (isAlreadySecured) {
    reason = `Your completed semesters (${input.doneCredits} credits) already secure a CGPA of ${input.targetCgpa.toFixed(2)}.`;
  } else if (!isAchievable) {
    reason = `Target CGPA ${input.targetCgpa.toFixed(2)} requires an average SGPA of ${requiredSgpa.toFixed(2)} across ${totalRemainingCredits} remaining credits, which exceeds the maximum 10.00. Maximum achievable CGPA is ${maxPossibleCgpa?.toFixed(2) ?? "—"}.`;
  } else {
    reason = `You need an average SGPA of ${requiredSgpa.toFixed(2)} across ${totalRemainingCredits} remaining credits (${currentSemCredits} current + ${input.futureCredits} future).`;
  }

  // Clamp effective target SGPA for subject-wise mapping
  const effectiveTargetSgpa = Math.max(0, Math.min(10, requiredSgpa));

  // Choose the lowest passing grade band whose gradePoint >= effectiveTargetSgpa
  // (or highest grade band if effectiveTargetSgpa is near 10)
  const sortedAsc = [...boundaries]
    .filter((b) => b.gradePoint > 0)
    .sort((a, b) => a.gradePoint - b.gradePoint);

  const subjectRequirements: SubjectTargetRequirement[] = input.currentSubjects.map((sub) => {
    const { internalMax, externalMax, totalMax, externalPassMin } = resolveSubjectScale(sub);

    const chosenBand =
      sortedAsc.find((b) => b.gradePoint >= effectiveTargetSgpa) ??
      sortedAsc[sortedAsc.length - 1];

    const requiredTotalMarks = Math.ceil((chosenBand.minPct / 100) * totalMax);
    const internalObtained = sub.internalMark;

    let requiredExternalMarks: number | null = null;
    let achievable = isAchievable;
    let explanation = "";

    if (internalObtained != null) {
      const rawExtNeeded = requiredTotalMarks - internalObtained;
      requiredExternalMarks = Math.max(externalPassMin, rawExtNeeded);
      if (requiredExternalMarks > externalMax) {
        achievable = false;
        explanation = `Needs ${requiredExternalMarks}/${externalMax} in external (with ${internalObtained}/${internalMax} internal), which exceeds max ${externalMax}.`;
      } else {
        explanation = `With ${internalObtained}/${internalMax} internal, you need at least ${requiredExternalMarks}/${externalMax} in the external exam for grade ${chosenBand.grade} (${chosenBand.gradePoint} GP).`;
      }
    } else {
      explanation = `Enter your internal marks to compute exact external marks needed for grade ${chosenBand.grade} (${chosenBand.minPct}% total).`;
    }

    // Next grade boundary above chosenBand
    const nextBand = sortedAsc.find((b) => b.gradePoint > chosenBand.gradePoint) ?? null;
    let marksToNextGrade: number | null = null;
    if (nextBand && internalObtained != null && requiredExternalMarks != null) {
      const nextTotal = Math.ceil((nextBand.minPct / 100) * totalMax);
      const nextExt = Math.max(externalPassMin, nextTotal - internalObtained);
      if (nextExt <= externalMax) {
        marksToNextGrade = Math.max(0, nextExt - requiredExternalMarks);
      }
    }

    return {
      code: sub.code,
      name: sub.name,
      credits: sub.credits,
      internalObtained,
      internalMax,
      externalMax,
      externalPassMin,
      requiredGrade: chosenBand.grade,
      requiredGradePoint: chosenBand.gradePoint,
      requiredTotalMarks,
      requiredExternalMarks,
      achievable,
      explanation,
      marksToNextGrade,
      nextGrade: nextBand?.grade ?? null,
    };
  });

  // Mathematically grounded recommendations
  const recommendations: TargetPlanResult["recommendations"] = [];

  const highestCredit = [...subjectRequirements].sort((a, b) => b.credits - a.credits)[0];
  if (highestCredit) {
    recommendations.push({
      title: `Prioritise ${highestCredit.code} (${highestCredit.name})`,
      detail: `Carries ${highestCredit.credits} credits — the highest weight in your current semester. Every +1 grade point here lifts your SGPA more than lower-credit courses.`,
      reason: "Calculated from subject credit weightage.",
      priority: "high",
    });
  }

  const hardSubjects = subjectRequirements
    .filter((r) => r.requiredExternalMarks != null && r.requiredExternalMarks / r.externalMax >= 0.75)
    .sort((a, b) => (b.requiredExternalMarks ?? 0) / b.externalMax - (a.requiredExternalMarks ?? 0) / a.externalMax);

  if (hardSubjects.length > 0) {
    const top = hardSubjects[0];
    recommendations.push({
      title: `High external target in ${top.code}`,
      detail: `Requires ${top.requiredExternalMarks}/${top.externalMax} (${Math.round(((top.requiredExternalMarks ?? 0) / top.externalMax) * 100)}%) in the external exam. Allocate extra weekly practice sessions to this course.`,
      reason: "Derived from your current internal marks and target CGPA.",
      priority: "high",
    });
  }

  const closeToNext = subjectRequirements
    .filter((r) => r.marksToNextGrade != null && r.marksToNextGrade > 0 && r.marksToNextGrade <= 8)
    .sort((a, b) => (a.marksToNextGrade ?? 99) - (b.marksToNextGrade ?? 99));

  if (closeToNext.length > 0) {
    const c = closeToNext[0];
    recommendations.push({
      title: `Close to ${c.nextGrade} in ${c.code}`,
      detail: `Only +${c.marksToNextGrade} additional external marks moves ${c.name} up to grade ${c.nextGrade}, giving you a safety buffer for your target CGPA.`,
      reason: "Based on grade boundary proximity.",
      priority: "medium",
    });
  }

  const missingInternals = subjectRequirements.filter((r) => r.internalObtained == null);
  if (missingInternals.length > 0) {
    recommendations.push({
      title: `Enter internal marks for ${missingInternals.length} subject${missingInternals.length > 1 ? "s" : ""}`,
      detail: `Internal marks are missing for ${missingInternals.map((m) => m.code).join(", ")}. Enter them in Current Semester to get exact external mark requirements.`,
      reason: "Incomplete internal assessment data.",
      priority: "low",
    });
  }

  return {
    targetCgpa: input.targetCgpa,
    doneCredits: input.doneCredits,
    currentSemCredits,
    futureCredits: input.futureCredits,
    totalRemainingCredits,
    requiredSgpa,
    isAchievable,
    isAlreadySecured,
    maxPossibleCgpa,
    reason,
    subjectRequirements,
    recommendations,
  };
}

export interface RequiredExternalResult {
  targetGrade: string;
  targetGradePoint: number;
  requiredTotalMarks: number;
  totalMax: number;
  internalObtained: number | null;
  internalMax: number;
  externalMax: number;
  externalPassMin: number;
  requiredExternalMarks: number | null;
  achievable: boolean;
  reason: string;
}

/**
 * Calculates the minimum external marks required for a subject to achieve a
 * selected target grade:
 *   Required External Marks = Required Total Marks for Target Grade - Internal Marks Obtained
 */
export function calculateRequiredExternalForGrade(
  sub: CurrentSubject,
  targetGrade: string,
  boundaries: GradeBoundary[] = DEFAULT_GRADE_BOUNDARIES
): RequiredExternalResult {
  const { internalMax, externalMax, totalMax, externalPassMin } = resolveSubjectScale(sub);
  const band =
    boundaries.find((b) => b.grade === targetGrade) ??
    boundaries[0];
  const requiredTotalMarks = Math.ceil((band.minPct / 100) * totalMax);
  const internal = deriveInternalAssessment(sub);

  if (!internal) {
    return {
      targetGrade: band.grade,
      targetGradePoint: band.gradePoint,
      requiredTotalMarks,
      totalMax,
      internalObtained: null,
      internalMax,
      externalMax,
      externalPassMin,
      requiredExternalMarks: null,
      achievable: false,
      reason: "Internal marks are pending — enter internal marks first to calculate required external marks.",
    };
  }

  const rawNeeded = Math.ceil(requiredTotalMarks - internal.obtained);
  const requiredExternalMarks =
    band.gradePoint > 0 ? Math.max(externalPassMin, Math.max(0, rawNeeded)) : 0;
  const achievable = requiredExternalMarks <= externalMax;

  const reason = achievable
    ? `With ${internal.obtained}/${internalMax} internal, you need at least ${requiredExternalMarks}/${externalMax} in external to reach ${requiredTotalMarks}/${totalMax} (${band.grade}).`
    : `Needs ${requiredExternalMarks}/${externalMax} in external (to reach ${requiredTotalMarks}/${totalMax} with ${internal.obtained}/${internalMax} internal), which exceeds the external maximum of ${externalMax}. Not achievable with current internal marks.`;

  return {
    targetGrade: band.grade,
    targetGradePoint: band.gradePoint,
    requiredTotalMarks,
    totalMax,
    internalObtained: internal.obtained,
    internalMax,
    externalMax,
    externalPassMin,
    requiredExternalMarks,
    achievable,
    reason,
  };
}
