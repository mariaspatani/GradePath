"use client";

/**
 * src/lib/context/CareerContext.tsx
 *
 * Mode-aware state provider for the Career Intelligence module.
 *   - Demo mode: uses sample data from careerDemoData.ts and deterministic
 *     rule-based analysis. Never touches Supabase.
 *   - Real mode: loads only the authenticated user's saved resumes, analyses,
 *     history, and skills assessments from Supabase. Never falls back to demo data.
 */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { analyseResumeText, type AnalysisResult } from "@/lib/careerAnalysis";
import {
  CAREER_HISTORY,
  DEMO_ANALYSIS,
  type HistoryEntry,
} from "@/lib/careerDemoData";
import { useAppMode } from "@/lib/context/AppModeContext";
import {
  listCareerHistory,
  listResumeAnalyses,
  listSkillsAssessments,
} from "@/lib/data/career";
import {
  analyseAndSaveResumeAction,
  saveSkillsAssessmentAction,
  type CareerAnalyseResult,
} from "@/lib/actions/careerActions";
import type {
  ResumeAnalysisRow,
  SkillsAssessmentRow,
} from "@/lib/database.types";

export interface RunAnalysisOptions {
  pageCount?: number | null;
}

export interface CareerHistoryItem extends HistoryEntry {
  analysisId?: string | null;
  provider?: string;
}

interface CareerContextValue {
  loading: boolean;
  error: string | null;
  analysis: AnalysisResult | null;
  history: CareerHistoryItem[];
  analyses: ResumeAnalysisRow[];
  assessments: SkillsAssessmentRow[];
  resumeName: string | null;
  analysedAt: string | null;
  /** Demo mode deterministic analysis */
  runAnalysis: (text: string, name: string, options?: RunAnalysisOptions) => AnalysisResult;
  /** Real mode server-side AI analysis + storage */
  runRealAnalysis: (formData: FormData) => Promise<CareerAnalyseResult>;
  /** Real mode self-assessment persistence */
  saveSelfAssessment: (input: {
    targetRole: string | null;
    selfAssessedSkills: Array<{
      name: string;
      category: "technical" | "tool" | "soft";
      level: number;
    }>;
    notes?: string | null;
  }) => Promise<{ success: boolean; error?: string }>;
  /** Switch active analysis from history */
  selectAnalysisById: (analysisId: string) => void;
  reload: () => void;
}

const CareerContext = createContext<CareerContextValue | null>(null);

const DEMO_NAME = "Anjali_Resume_v3.txt";
const DEMO_DATE = "2026-11-28";

function topSkillOf(a: AnalysisResult): string {
  const match = a.skills
    .filter((s) => s.inResume)
    .sort((x, y) => y.level - x.level)[0];
  return match?.name ?? "—";
}

export function CareerProvider({ children }: { children: ReactNode }) {
  const { mode, user } = useAppMode();
  const userId = user?.id ?? null;

  const [loading, setLoading] = useState(mode === "real");
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(
    mode === "demo" ? DEMO_ANALYSIS : null
  );
  const [history, setHistory] = useState<CareerHistoryItem[]>(
    mode === "demo" ? CAREER_HISTORY : []
  );
  const [analyses, setAnalyses] = useState<ResumeAnalysisRow[]>([]);
  const [assessments, setAssessments] = useState<SkillsAssessmentRow[]>([]);
  const [resumeName, setResumeName] = useState<string | null>(
    mode === "demo" ? DEMO_NAME : null
  );
  const [analysedAt, setAnalysedAt] = useState<string | null>(
    mode === "demo" ? DEMO_DATE : null
  );
  const [reloadToken, setReloadToken] = useState(0);

  const reload = useCallback(() => setReloadToken((t) => t + 1), []);

  useEffect(() => {
    if (mode !== "real") return;
    let active = true;

    const load = async () => {
      if (!userId) {
        if (active) {
          setAnalysis(null);
          setHistory([]);
          setAnalyses([]);
          setAssessments([]);
          setResumeName(null);
          setAnalysedAt(null);
          setLoading(false);
        }
        return;
      }

      if (active) {
        setLoading(true);
        setError(null);
      }

      const [analysesRes, historyRes, assessRes] = await Promise.all([
        listResumeAnalyses(),
        listCareerHistory(),
        listSkillsAssessments(),
      ]);

      if (!active) return;

      if (analysesRes.error || historyRes.error || assessRes.error) {
        const msg =
          analysesRes.error ?? historyRes.error ?? assessRes.error ?? "Failed to load career data.";
        setError(msg);
        setLoading(false);
        return;
      }

      const loadedAnalyses = analysesRes.data ?? [];
      const loadedHistory = (historyRes.data ?? []).map((h) => ({
        id: h.id,
        analysisId: h.analysis_id,
        createdAt: h.created_at.slice(0, 10),
        resumeName: h.resume_name,
        score: h.score,
        skillsFound: h.skills_found,
        topSkill: h.top_skill,
        provider: h.provider,
      }));
      const loadedAssessments = assessRes.data ?? [];

      setAnalyses(loadedAnalyses);
      setHistory(loadedHistory);
      setAssessments(loadedAssessments);

      if (loadedAnalyses.length > 0) {
        const latest = loadedAnalyses[0];
        setAnalysis(latest.analysis as unknown as AnalysisResult);
        setResumeName(latest.resume_name);
        setAnalysedAt(latest.created_at.slice(0, 10));
      } else {
        setAnalysis(null);
        setResumeName(null);
        setAnalysedAt(null);
      }

      setLoading(false);
    };

    Promise.resolve().then(load);
    return () => {
      active = false;
    };
  }, [mode, userId, reloadToken]);

  const runAnalysis = useCallback(
    (text: string, name: string, options?: RunAnalysisOptions) => {
      const result = analyseResumeText(text, {
        pageCount: options?.pageCount ?? null,
      });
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
          provider: "rule-based",
        },
        ...prev,
      ]);
      return result;
    },
    []
  );

  const runRealAnalysis = useCallback(
    async (formData: FormData): Promise<CareerAnalyseResult> => {
      const res = await analyseAndSaveResumeAction(formData);
      if (res.success) {
        setAnalysis(res.analysis);
        setResumeName(res.resumeName);
        setAnalysedAt(res.analysedAt);
        setHistory((prev) => [
          {
            id: res.historyEntry.id,
            analysisId: res.analysisId,
            createdAt: res.analysedAt,
            resumeName: res.resumeName,
            score: res.analysis.score,
            skillsFound: res.historyEntry.skills_found,
            topSkill: res.historyEntry.top_skill,
            provider: res.historyEntry.provider,
          },
          ...prev,
        ]);
        setAssessments((prev) => [res.assessment, ...prev]);
        // Refresh full list in background
        reload();
      }
      return res;
    },
    [reload]
  );

  const saveSelfAssessment = useCallback(
    async (input: {
      targetRole: string | null;
      selfAssessedSkills: Array<{
        name: string;
        category: "technical" | "tool" | "soft";
        level: number;
      }>;
      notes?: string | null;
    }) => {
      if (mode !== "real") {
        return { success: true };
      }
      const res = await saveSkillsAssessmentAction(input);
      if (res.success) {
        setAssessments((prev) => [res.assessment, ...prev]);
        return { success: true };
      }
      return { success: false, error: res.error };
    },
    [mode]
  );

  const selectAnalysisById = useCallback(
    (analysisId: string) => {
      const found = analyses.find((a) => a.id === analysisId);
      if (found) {
        setAnalysis(found.analysis as unknown as AnalysisResult);
        setResumeName(found.resume_name);
        setAnalysedAt(found.created_at.slice(0, 10));
      }
    },
    [analyses]
  );

  return (
    <CareerContext.Provider
      value={{
        loading,
        error,
        analysis,
        history,
        analyses,
        assessments,
        resumeName,
        analysedAt,
        runAnalysis,
        runRealAnalysis,
        saveSelfAssessment,
        selectAnalysisById,
        reload,
      }}
    >
      {children}
    </CareerContext.Provider>
  );
}

export function useCareer(): CareerContextValue {
  const ctx = useContext(CareerContext);
  if (!ctx) throw new Error("useCareer must be used inside <CareerProvider>");
  return ctx;
}
