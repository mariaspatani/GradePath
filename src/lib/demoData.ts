import type { SemesterRecord } from "./types";

/** Demo semester results (Sem 1–5 verified) */
export const SEMESTERS: SemesterRecord[] = [
  { sem: 1, sgpa: 7.8, credits: 22 },
  { sem: 2, sgpa: 8.1, credits: 23 },
  { sem: 3, sgpa: 8.4, credits: 22 },
  { sem: 4, sgpa: 8.2, credits: 24 },
  { sem: 5, sgpa: 8.9, credits: 23 },
];

/** Sem 6 projected SGPA and credits */
export const PROJ_SGPA = 8.6;
export const PROJ_CREDITS = 22;

/** Remaining credits after Sem 6 (Sem 7 + 8) */
export const REM_CREDITS = 66;

/** Default target CGPA */
export const DEFAULT_TARGET = 8.5;

/** Derived totals from verified semesters */
export const DONE_CREDITS = SEMESTERS.reduce((a, s) => a + s.credits, 0);
export const DONE_POINTS = SEMESTERS.reduce((a, s) => a + s.sgpa * s.credits, 0);
export const CURRENT_CGPA = DONE_POINTS / DONE_CREDITS;

/** Scenario initial values */
export const INITIAL_SCENARIOS = [7.5, 8.6, 9.3];

export function fmt(x: number, d = 2): string {
  return x.toFixed(d);
}
