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

export function predictSubjectOutcome(
  sub: CurrentSubject,
  boundaries: GradeBoundary[] = DEFAULT_GRADE_BOUNDARIES
): SubjectPrediction | null {
  const internalMax = sub.internalMax ?? 50;
  const externalMax = sub.externalMax ?? 100;
  const externalPassMin = sub.externalPassMin ?? Math.round(externalMax * 0.4);

  if (sub.internalMark == null || sub.expectedExternal == null) {
    return null;
  }

  const internalObtained = Math.max(0, Math.min(sub.internalMark, internalMax));
  const expectedExternal = Math.max(0, Math.min(sub.expectedExternal, externalMax));
  const totalObtained = internalObtained + expectedExternal;
  const totalMax = internalMax + externalMax;
  const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
  const passesExternal = expectedExternal >= externalPassMin;
  const band = gradeFromPercentage(percentage, passesExternal, boundaries);

  return {
    code: sub.code,
    name: sub.name,
    credits: sub.credits,
    internalObtained,
    internalMax,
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

export function predictSemesterSgpa(
  subjects: CurrentSubject[],
  boundaries: GradeBoundary[] = DEFAULT_GRADE_BOUNDARIES
): {
  sgpa: number | null;
  totalCredits: number;
  predictedCount: number;
  predictions: SubjectPrediction[];
} {
  const predictions: SubjectPrediction[] = [];
  let credits = 0;
  let points = 0;

  for (const s of subjects) {
    const pred = predictSubjectOutcome(s, boundaries);
    if (!pred) continue;
    predictions.push(pred);
    credits += s.credits;
    points += s.credits * pred.predictedGradePoint;
  }

  return {
    sgpa: credits > 0 ? points / credits : null,
    totalCredits: credits,
    predictedCount: predictions.length,
    predictions,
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
    const internalMax = sub.internalMax ?? 50;
    const externalMax = sub.externalMax ?? 100;
    const externalPassMin = sub.externalPassMin ?? Math.round(externalMax * 0.4);
    const totalMax = internalMax + externalMax;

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
