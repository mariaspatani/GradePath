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
  code: string;
  name: string;
  credits: number;
  type: "theory" | "lab" | "project";
  internalMark: number | null;
  assignmentMark: number | null;
  series1: number | null;
  series2: number | null;
  expectedExternal: number | null;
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

export type AppMode = "demo" | "real";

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
