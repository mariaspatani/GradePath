/**
 * src/lib/ai/resumeAi.ts
 *
 * Server-side AI resume analysis using Gemini (primary) and Groq (fallback).
 * Validates the structured JSON returned by the LLM and normalizes it into
 * `AnalysisResult` so the Career UI can render it consistently.
 */

import { generateStructuredJson } from "./provider";
import {
  analyseResumeText,
  type AnalysisResult,
  type ResumeSection,
  type SkillCategory,
  type SkillItem,
  type Suggestion,
} from "@/lib/careerAnalysis";

interface RawAiResumeResponse {
  score?: unknown;
  grade?: unknown;
  readinessSummary?: unknown;
  contact?: {
    email?: unknown;
    phone?: unknown;
    linkedin?: unknown;
    github?: unknown;
    website?: unknown;
  };
  summary?: {
    present?: unknown;
    text?: unknown;
  };
  education?: unknown;
  experience?: unknown;
  projects?: unknown;
  certifications?: unknown;
  sections?: Array<{
    id?: unknown;
    label?: unknown;
    present?: unknown;
    weight?: unknown;
    hint?: unknown;
  }>;
  skills?: Array<{
    name?: unknown;
    category?: unknown;
    level?: unknown;
    inResume?: unknown;
  }>;
  missingSkills?: unknown;
  keywords?: unknown;
  strengths?: unknown;
  weaknesses?: unknown;
  suggestions?: Array<{
    severity?: unknown;
    title?: unknown;
    detail?: unknown;
  }>;
}

function asString(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

function asStringArray(v: unknown, max = 12): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => (typeof x === "string" ? x.trim() : ""))
    .filter(Boolean)
    .slice(0, max);
}

function clampScore(v: unknown, fallback: number): number {
  if (typeof v !== "number" || !Number.isFinite(v)) return fallback;
  return Math.max(0, Math.min(100, Math.round(v)));
}

function gradeFor(score: number): string {
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Strong";
  if (score >= 55) return "Good";
  if (score >= 40) return "Fair";
  return "Needs work";
}

function normalizeCategory(raw: unknown): SkillCategory {
  if (raw === "tool" || raw === "soft" || raw === "technical") return raw;
  return "technical";
}

function normalizeSeverity(raw: unknown): "high" | "medium" | "low" {
  if (raw === "high" || raw === "medium" || raw === "low") return raw;
  return "medium";
}

const SYSTEM_PROMPT = `You are an expert technical career advisor and ATS resume evaluator.
Analyze ONLY the actual resume text provided by the user. Never invent experience, degrees, certifications, or skills that do not appear in the resume.
Return strictly valid JSON matching this exact schema:
{
  "score": number (0-100 integer reflecting completeness, impact, clarity, and ATS readiness),
  "grade": string ("Excellent" | "Strong" | "Good" | "Fair" | "Needs work"),
  "readinessSummary": string (2-3 sentence honest career readiness assessment based strictly on the resume),
  "contact": {
    "email": string | null,
    "phone": string | null,
    "linkedin": string | null,
    "github": string | null,
    "website": string | null
  },
  "summary": {
    "present": boolean,
    "text": string | null
  },
  "education": string[] (concise entries extracted from the resume),
  "experience": string[] (concise work/internship entries extracted from the resume),
  "projects": string[] (concise project entries extracted from the resume),
  "certifications": string[] (certifications extracted from the resume),
  "sections": [
    { "id": "contact"|"summary"|"education"|"skills"|"projects"|"experience"|"certifications"|"achievements", "label": string, "present": boolean, "weight": number, "hint": string }
  ],
  "skills": [
    { "name": string, "category": "technical"|"tool"|"soft", "level": number (40-95 if inResume else 0), "inResume": boolean }
  ],
  "missingSkills": string[] (3-8 relevant skills missing for the target role or general tech readiness),
  "keywords": string[] (top ATS keywords actually found in the resume),
  "strengths": string[] (3-6 specific strengths observed in the resume),
  "weaknesses": string[] (3-8 specific weaknesses or gaps observed in the resume),
  "suggestions": [
    { "severity": "high"|"medium"|"low", "title": string, "detail": string }
  ]
}`;

export async function analyseResumeWithAI(input: {
  text: string;
  pageCount?: number | null;
  targetRole?: string | null;
}): Promise<AnalysisResult> {
  const trimmed = input.text.trim();
  if (!trimmed) {
    throw new Error("Resume text is empty.");
  }

  // Compute deterministic stats (wordCount, bullets, quantified, actionVerbs)
  // and baseline sections so we always have accurate counts.
  const baseline = analyseResumeText(trimmed, {
    pageCount: input.pageCount ?? null,
  });

  const roleLine = input.targetRole?.trim()
    ? `Target Role: ${input.targetRole.trim()}\n`
    : "Target Role: General Software / Engineering Graduate\n";

  // Keep prompt within safe token budget while preserving full resume signal
  const clippedText = trimmed.slice(0, 18000);

  const aiResp = await generateStructuredJson<RawAiResumeResponse>({
    systemPrompt: SYSTEM_PROMPT,
    userPrompt: `${roleLine}\n--- RESUME TEXT START ---\n${clippedText}\n--- RESUME TEXT END ---`,
    temperature: 0.2,
  });

  const raw = aiResp.data;
  if (!raw || typeof raw !== "object") {
    throw new Error("AI response was not a valid object.");
  }

  const score = clampScore(raw.score, baseline.score);
  const grade = asString(raw.grade) ?? gradeFor(score);

  const contact = {
    email: asString(raw.contact?.email) ?? baseline.contact.email,
    phone: asString(raw.contact?.phone) ?? baseline.contact.phone,
    linkedin: asString(raw.contact?.linkedin) ?? baseline.contact.linkedin,
    github: asString(raw.contact?.github) ?? baseline.contact.github,
    website: asString(raw.contact?.website) ?? baseline.contact.website,
  };

  const summaryText = asString(raw.summary?.text) ?? baseline.summary.text;
  const summaryPresent =
    typeof raw.summary?.present === "boolean"
      ? raw.summary.present
      : Boolean(summaryText);

  // Merge AI sections with baseline definitions so all 8 standard sections exist
  const aiSectionsById = new Map<string, ResumeSection>();
  if (Array.isArray(raw.sections)) {
    for (const s of raw.sections) {
      const id = asString(s?.id);
      if (!id) continue;
      aiSectionsById.set(id, {
        id,
        label: asString(s.label) ?? id,
        present: Boolean(s.present),
        weight: typeof s.weight === "number" ? s.weight : 10,
        hint: asString(s.hint) ?? "",
      });
    }
  }
  const sections: ResumeSection[] = baseline.sections.map((b) => {
    const aiSec = aiSectionsById.get(b.id);
    if (!aiSec) return b;
    return {
      ...b,
      present: aiSec.present,
      hint: aiSec.hint || b.hint,
    };
  });

  // Normalize AI-extracted skills
  const skillMap = new Map<string, SkillItem>();
  if (Array.isArray(raw.skills)) {
    for (const s of raw.skills) {
      const name = asString(s?.name);
      if (!name) continue;
      const inResume = typeof s.inResume === "boolean" ? s.inResume : true;
      const level = inResume
        ? clampScore(s.level, 70)
        : 0;
      skillMap.set(name.toLowerCase(), {
        name,
        category: normalizeCategory(s?.category),
        level,
        inResume,
      });
    }
  }
  // Ensure any deterministic skills found in text are not lost if AI omitted them
  for (const bSkill of baseline.skills) {
    if (bSkill.inResume && !skillMap.has(bSkill.name.toLowerCase())) {
      skillMap.set(bSkill.name.toLowerCase(), bSkill);
    }
  }
  const skills = Array.from(skillMap.values());

  const suggestions: Suggestion[] = Array.isArray(raw.suggestions)
    ? raw.suggestions
        .map((s, idx): Suggestion | null => {
          const title = asString(s?.title);
          const detail = asString(s?.detail);
          if (!title || !detail) return null;
          return {
            id: `ai-sug-${idx + 1}`,
            severity: normalizeSeverity(s?.severity),
            title,
            detail,
          };
        })
        .filter((x): x is Suggestion => x !== null)
    : baseline.suggestions;

  const strengths = asStringArray(raw.strengths, 8);
  const weaknesses = asStringArray(raw.weaknesses, 8);
  const keywords = asStringArray(raw.keywords, 24);

  return {
    score,
    grade,
    engine: aiResp.provider,
    model: aiResp.model,
    targetRole: input.targetRole?.trim() || null,
    sections,
    skills: skills.length > 0 ? skills : baseline.skills,
    suggestions: suggestions.length > 0 ? suggestions : baseline.suggestions,
    strengths: strengths.length > 0 ? strengths : baseline.strengths,
    weaknesses: weaknesses.length > 0 ? weaknesses : baseline.weaknesses,
    keywords: keywords.length > 0 ? keywords : baseline.keywords,
    contact,
    summary: {
      present: summaryPresent,
      text: summaryText,
      wordCount: summaryText ? summaryText.split(/\s+/).length : 0,
    },
    stats: baseline.stats,
    education: asStringArray(raw.education, 8),
    experience: asStringArray(raw.experience, 10),
    projects: asStringArray(raw.projects, 10),
    certifications: asStringArray(raw.certifications, 10),
    missingSkills: asStringArray(raw.missingSkills, 10),
    readinessSummary: asString(raw.readinessSummary),
    wordCount: baseline.wordCount,
    generatedAt: new Date().toISOString(),
  };
}
