export interface SemesterRecord {
  sem: number;
  sgpa: number;
  credits: number;
}

export interface SubjectRecord {
  code: string;
  name: string;
  credits: number;
  grade: string;
  gradePoint: number;
  sem: number;
  type: "theory" | "lab" | "project";
}

export interface CurrentSubject {
  id?: string;
  code: string;
  name: string;
  credits: number;
  type: "theory" | "lab" | "project";
  internalMark: number | null;
  internalMax?: number;
  assignmentMark: number | null;
  assignmentMax?: number;
  series1: number | null;
  series1Max?: number;
  series2: number | null;
  series2Max?: number;
  attendanceMark?: number | null;
  attendanceMax?: number;
  expectedExternal: number | null;
  externalMax?: number;
  externalPassMin?: number;
}

export type AppTab =
  | "dash"
  | "profile"
  | "results"
  | "current"
  | "sgpa"
  | "plan"
  | "scen"
  | "analytics"
  | "settings";

/** Top-level GradePath modules. Each has its own layout, navigation and data. */
export type AppModule = "academic" | "career";

export type AppMode = "demo" | "real";

/** Navigation tabs inside the Career module (Academic uses AppTab). */
export type CareerTab =
  | "dash"
  | "resume"
  | "skills"
  | "improve"
  | "history";

export interface Scenario {
  id: string;
  name: string;
  sgpa: number;
  color: string;
}

export interface AppUser {
  id: string;
  email: string | null;
  display_name: string | null;
}
