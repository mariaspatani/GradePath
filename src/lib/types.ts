export interface SemesterRecord {
  sem: number;
  sgpa: number;
  credits: number;
}

export interface SubjectRecord {
  code: string;
  name: string;
  credits: number;
  grade: string;        // e.g. "S", "A+", "A", "B+", "B", "C"
  gradePoint: number;   // 10, 9, 8, 7, 6, 5
  sem: number;
  type: "theory" | "lab" | "project";
}

export interface CurrentSubject {
  code: string;
  name: string;
  credits: number;
  type: "theory" | "lab" | "project";
  internalMark: number | null;    // out of 50
  assignmentMark: number | null;  // out of 10
  series1: number | null;         // out of 30
  series2: number | null;         // out of 30
  expectedExternal: number | null; // out of 70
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

export type AppView = "land" | "app";

export interface Scenario {
  id: string;
  name: string;
  sgpa: number;
  color: string;
}
