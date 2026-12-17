"use client";

/**
 * src/lib/context/CareerContext.tsx
 *
 * Holds the current resume analysis + history for the Career module.
 * Mounted only inside the DEMO career shell — real mode never renders demo
 * data (see CareerRealNotice).
 */

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { analyseResumeText, type AnalysisResult } from "@/lib/careerAnalysis";
import {
  CAREER_HISTORY,
  DEMO_ANALYSIS,
  type HistoryEntry,
} from "@/lib/careerDemoData";

export interface RunAnalysisOptions {
  /** Page count of the source file (PDFs), threaded into the analysis stats. */
  pageCount?: number | null;
}

interface CareerContextValue {
  analysis: AnalysisResult;
  history: HistoryEntry[];
  resumeName: string;
  analysedAt: string;
  runAnalysis: (text: string, name: string, options?: RunAnalysisOptions) => AnalysisResult;
}

const CareerContext = createContext<CareerContextValue | null>(null);

const DEMO_NAME = "Anjali_Resume_v3.txt";
const DEMO_DATE = "2026-11-28";

function topSkillOf(a: AnalysisResult): string {
  const match = a.skills.filter((s) => s.inResume).sort((x, y) => y.level - x.level)[0];
  return match?.name ?? "—";
}

export function CareerProvider({ children }: { children: ReactNode }) {
  const [analysis, setAnalysis] = useState<AnalysisResult>(DEMO_ANALYSIS);
  const [history, setHistory] = useState<HistoryEntry[]>(CAREER_HISTORY);
  const [resumeName, setResumeName] = useState(DEMO_NAME);
  const [analysedAt, setAnalysedAt] = useState(DEMO_DATE);

  const runAnalysis = useCallback((text: string, name: string, options?: RunAnalysisOptions) => {
    const result = analyseResumeText(text, { pageCount: options?.pageCount ?? null });
    const skillsFound = result.skills.filter((s) => s.inResume).length;
    setAnalysis(result);
    setResumeName(name);
    const now = new Date().toISOString().slice(0, 10);
    setAnalysedAt(now);
    setHistory((prev) => [
      {
        id: `h-${Date.now()}`,
        createdAt: now,
        resumeName: name,
        score: result.score,
        skillsFound,
        topSkill: topSkillOf(result),
      },
      ...prev,
    ]);
    return result;
  }, []);

  return (
    <CareerContext.Provider value={{ analysis, history, resumeName, analysedAt, runAnalysis }}>
      {children}
    </CareerContext.Provider>
  );
}

export function useCareer(): CareerContextValue {
  const ctx = useContext(CareerContext);
  if (!ctx) throw new Error("useCareer must be used inside <CareerProvider>");
  return ctx;
}
