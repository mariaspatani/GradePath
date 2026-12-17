/**
 * src/lib/careerDemoData.ts
 *
 * Sample dataset for the Career Intelligence module's DEMO mode.
 * Kept fully separate from the Academic sample data (demoData.ts) so the two
 * modules never share state or values.
 */

import { analyseResumeText, type AnalysisResult } from "./careerAnalysis";

/* ── Demo student profile ────────────────────────────────────────────────── */
export const CAREER_PROFILE = {
  name: "Anjali",
  headline: "Final-year Computer Science student",
  targetRole: "Frontend Engineer",
  location: "Kerala, India",
};

/* ── Sample resume text (used by the built-in demo analysis) ─────────────── */
export const DEMO_RESUME_TEXT = `
Anjali Menon
Frontend Developer · anjali@example.com · github.com/anjali · linkedin.com/in/anjali

Professional Summary
Final-year Computer Science student passionate about building accessible, performant web
interfaces. Comfortable across the modern JavaScript stack and eager to grow as a frontend engineer.

Education
B.Tech Computer Science & Engineering, SJCET Palai — 2022–2026. Current CGPA: 8.31.

Skills
JavaScript, TypeScript, React, Next.js, HTML, CSS, Tailwind CSS, Node.js, Git, Figma.

Projects
CampusConnect — built a React + Firebase notice board used by 300+ students; reduced
notice lookup time by 60%.
StudyTrack — developed a Next.js dashboard that visualises study hours with charts.

Experience
Web Development Intern at a local startup — implemented 5 responsive landing pages and
collaborated with designers to ship a component library.

Certifications
Meta Front-End Developer (Coursera), Responsive Web Design (freeCodeCamp).

Achievements
Winner, SJCET Hackathon 2025. 3rd rank in inter-college coding contest.
`.trim();

/* ── Live demo analysis (recomputed from the sample resume) ───────────────── */
export const DEMO_ANALYSIS: AnalysisResult = analyseResumeText(DEMO_RESUME_TEXT);

/* ── Analysis history (previous runs stored in demo mode) ────────────────── */
export interface HistoryEntry {
  id: string;
  createdAt: string;
  resumeName: string;
  score: number;
  skillsFound: number;
  topSkill: string;
}

export const CAREER_HISTORY: HistoryEntry[] = [
  {
    id: "h3",
    createdAt: "2026-11-28",
    resumeName: "Anjali_Resume_v3.txt",
    score: 92,
    skillsFound: 22,
    topSkill: "React",
  },
  {
    id: "h2",
    createdAt: "2026-10-14",
    resumeName: "Anjali_Resume_v2.txt",
    score: 78,
    skillsFound: 17,
    topSkill: "JavaScript",
  },
  {
    id: "h1",
    createdAt: "2026-09-02",
    resumeName: "Anjali_Resume_v1.txt",
    score: 61,
    skillsFound: 11,
    topSkill: "HTML/CSS",
  },
];

/* ── Derived demo aggregates ─────────────────────────────────────────────── */
export function careerReadiness(a: AnalysisResult) {
  const presentSections = a.sections.filter((s) => s.present).length;
  const skillBoost = Math.min(20, a.skills.filter((s) => s.inResume).length);
  const readiness = Math.min(100, Math.round(a.score * 0.7 + skillBoost * 1.5));
  return {
    readiness,
    presentSections,
    totalSections: a.sections.length,
    skillsFound: a.skills.filter((s) => s.inResume).length,
    suggestions: a.suggestions.length,
  };
}
