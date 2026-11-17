import type { SemesterRecord, SubjectRecord, CurrentSubject } from "./types";

// ─── Verified semester results ────────────────────────────────────────────────
export const SEMESTERS: SemesterRecord[] = [
  { sem: 1, sgpa: 7.8, credits: 22 },
  { sem: 2, sgpa: 8.1, credits: 23 },
  { sem: 3, sgpa: 8.4, credits: 22 },
  { sem: 4, sgpa: 8.2, credits: 24 },
  { sem: 5, sgpa: 8.9, credits: 23 },
];

// ─── Projected Sem 6 ─────────────────────────────────────────────────────────
export const PROJ_SGPA = 8.6;
export const PROJ_CREDITS = 22;

// ─── Remaining after Sem 6 (Sem 7 + 8) ───────────────────────────────────────
export const REM_CREDITS = 66;

// ─── Goals ───────────────────────────────────────────────────────────────────
export const DEFAULT_TARGET = 8.5;

// ─── Derived totals ───────────────────────────────────────────────────────────
export const DONE_CREDITS = SEMESTERS.reduce((a, s) => a + s.credits, 0);
export const DONE_POINTS  = SEMESTERS.reduce((a, s) => a + s.sgpa * s.credits, 0);
export const CURRENT_CGPA = DONE_POINTS / DONE_CREDITS;

// ─── Scenario seed values ────────────────────────────────────────────────────
export const INITIAL_SCENARIOS = [7.5, 8.6, 9.3];

// ─── Subject-wise demo records (Sems 1–5) ────────────────────────────────────
// Grade-point mapping (KTU-style): S=10,A+=9,A=8,B+=7,B=6,C=5,D=4,F=0
export const SUBJECT_RECORDS: SubjectRecord[] = [
  // Sem 1
  { sem:1, code:"MAT101", name:"Linear Algebra & Calculus", credits:4, grade:"A", gradePoint:8, type:"theory" },
  { sem:1, code:"PHT100", name:"Engineering Physics A", credits:4, grade:"B+", gradePoint:7, type:"theory" },
  { sem:1, code:"CYT100", name:"Engineering Chemistry", credits:4, grade:"B+", gradePoint:7, type:"theory" },
  { sem:1, code:"EST100", name:"Engineering Mechanics", credits:4, grade:"B", gradePoint:6, type:"theory" },
  { sem:1, code:"ESL120", name:"Civil Engineering Workshop", credits:2, grade:"A+", gradePoint:9, type:"lab" },
  { sem:1, code:"HUT200", name:"Professional Communication", credits:2, grade:"A", gradePoint:8, type:"theory" },
  { sem:1, code:"PHH110", name:"Physics Lab", credits:2, grade:"A+", gradePoint:9, type:"lab" },
  // Sem 2
  { sem:2, code:"MAT102", name:"Vector Calculus, Differential Equations", credits:4, grade:"A+", gradePoint:9, type:"theory" },
  { sem:2, code:"PHT110", name:"Engineering Physics B", credits:4, grade:"A", gradePoint:8, type:"theory" },
  { sem:2, code:"EST130", name:"Engineering Graphics", credits:4, grade:"B+", gradePoint:7, type:"theory" },
  { sem:2, code:"EST102", name:"Programming in C", credits:4, grade:"A", gradePoint:8, type:"theory" },
  { sem:2, code:"CYH110", name:"Chemistry Lab", credits:2, grade:"A+", gradePoint:9, type:"lab" },
  { sem:2, code:"ESL130", name:"IT Workshop", credits:2, grade:"A+", gradePoint:9, type:"lab" },
  { sem:2, code:"HUT210", name:"Life Skills", credits:2, grade:"A", gradePoint:8, type:"theory" },
  // Sem 3
  { sem:3, code:"MAT201", name:"Discrete Mathematical Structures", credits:4, grade:"A+", gradePoint:9, type:"theory" },
  { sem:3, code:"CST201", name:"Data Structures", credits:4, grade:"A", gradePoint:8, type:"theory" },
  { sem:3, code:"CST203", name:"Logic System Design", credits:4, grade:"A", gradePoint:8, type:"theory" },
  { sem:3, code:"CST205", name:"Object Oriented Programming using Java", credits:4, grade:"A", gradePoint:8, type:"theory" },
  { sem:3, code:"CSL201", name:"Data Structures Lab", credits:2, grade:"S", gradePoint:10, type:"lab" },
  { sem:3, code:"CSL203", name:"Logic Design Lab", credits:2, grade:"A+", gradePoint:9, type:"lab" },
  { sem:3, code:"HUT300", name:"Industrial Economics & Foreign Trade", credits:2, grade:"B+", gradePoint:7, type:"theory" },
  // Sem 4
  { sem:4, code:"MAT206", name:"Graph Theory", credits:4, grade:"A", gradePoint:8, type:"theory" },
  { sem:4, code:"CST202", name:"Computer Organization & Architecture", credits:4, grade:"B+", gradePoint:7, type:"theory" },
  { sem:4, code:"CST204", name:"Design & Analysis of Algorithms", credits:4, grade:"A", gradePoint:8, type:"theory" },
  { sem:4, code:"CST206", name:"Operating Systems", credits:4, grade:"B+", gradePoint:7, type:"theory" },
  { sem:4, code:"CSL202", name:"System Software Lab", credits:2, grade:"A+", gradePoint:9, type:"lab" },
  { sem:4, code:"CSL204", name:"OS Lab", credits:2, grade:"A", gradePoint:8, type:"lab" },
  { sem:4, code:"CST208", name:"Microprocessors & Microcontrollers", credits:4, grade:"B", gradePoint:6, type:"theory" },
  // Sem 5
  { sem:5, code:"CST301", name:"Formal Languages & Automata Theory", credits:4, grade:"A+", gradePoint:9, type:"theory" },
  { sem:5, code:"CST303", name:"Computer Networks", credits:4, grade:"A+", gradePoint:9, type:"theory" },
  { sem:5, code:"CST305", name:"System Software", credits:4, grade:"A", gradePoint:8, type:"theory" },
  { sem:5, code:"CST307", name:"Database Management Systems", credits:4, grade:"S", gradePoint:10, type:"theory" },
  { sem:5, code:"CSL331", name:"Network Lab", credits:2, grade:"S", gradePoint:10, type:"lab" },
  { sem:5, code:"CSL333", name:"DBMS Lab", credits:2, grade:"A+", gradePoint:9, type:"lab" },
  { sem:5, code:"HUT310", name:"Principles of Management", credits:3, grade:"A", gradePoint:8, type:"theory" },
];

// ─── Current semester subjects (Sem 6, in-progress) ──────────────────────────
export const CURRENT_SUBJECTS: CurrentSubject[] = [
  {
    code:"CST302", name:"Compiler Design", credits:4, type:"theory",
    internalMark:40, assignmentMark:9, series1:24, series2:26, expectedExternal:60,
  },
  {
    code:"CST304", name:"Computer Graphics", credits:4, type:"theory",
    internalMark:38, assignmentMark:8, series1:22, series2:25, expectedExternal:55,
  },
  {
    code:"CST306", name:"Distributed Computing", credits:4, type:"theory",
    internalMark:42, assignmentMark:10, series1:27, series2:28, expectedExternal:62,
  },
  {
    code:"CST308", name:"Cryptography & Network Security", credits:4, type:"theory",
    internalMark:36, assignmentMark:7, series1:21, series2:24, expectedExternal:52,
  },
  {
    code:"CSL332", name:"Compiler Lab", credits:2, type:"lab",
    internalMark:46, assignmentMark:null, series1:null, series2:null, expectedExternal:null,
  },
  {
    code:"CSP301", name:"Mini Project", credits:4, type:"project",
    internalMark:null, assignmentMark:null, series1:null, series2:null, expectedExternal:null,
  },
];

// ─── Grade-point table ────────────────────────────────────────────────────────
export const GRADE_TABLE: Record<string, number> = {
  S: 10, "A+": 9, A: 8, "B+": 7, B: 6, C: 5, D: 4, F: 0,
};

export const GRADE_COLORS: Record<string, string> = {
  S:    "#5B4B9A",
  "A+": "#7B83E8",
  A:    "#7FAF96",
  "B+": "#E3B25C",
  B:    "#E7A9B8",
  C:    "#a0aec0",
  D:    "#fc8181",
  F:    "#e53e3e",
};

// ─── Formatter ───────────────────────────────────────────────────────────────
export function fmt(x: number, d = 2): string {
  return x.toFixed(d);
}
