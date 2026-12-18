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

export type AssessmentCategory =
  | "Sessional Exams"
  | "Module Test"
  | "Class Projects"
  | "Projects"
  | "Assignments"
  | "Tutorials"
  | "Seminars"
  | "Self Study"
  | "Internal Marks"
  | "Lab Evaluation"
  | "Lab Internal Test"
  | "Other";

export interface AssessmentComponentEntry {
  category: AssessmentCategory;
  componentName: string;
  componentCode: string;
  maximumMarks: number | null;
  marksObtained: number | null;
  status: "present" | "missing";
}

export interface CurrentSubject {
  id?: string;
  code: string;
  name: string;
  credits: number;
  creditsConfirmed?: boolean;
  creditSource?: "curriculum" | "manual" | "missing";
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
  components?: AssessmentComponentEntry[];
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
