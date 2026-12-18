"use server";

/**
 * src/lib/actions/careerActions.ts
 *
 * Server Actions for Career Intelligence Real Mode:
 *   - Upload resume to private `resumes` Storage bucket
 *   - Extract text (including OCR fallback for scanned PDFs via Gemini)
 *   - Run AI analysis via Gemini (primary) / Groq (fallback)
 *   - Save to `resumes`, `resume_analyses`, `career_history`, `skills_assessments`
 *   - Save user-entered skills assessments
 */

import { cookies } from "next/headers";
import { createClient as createUserClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { analyseResumeWithAI } from "@/lib/ai/resumeAi";
import { AiServiceError, getAiConfigurationStatus } from "@/lib/ai/provider";
import { ocrDocumentWithGemini } from "@/lib/ai/ocr";
import type { AnalysisResult } from "@/lib/careerAnalysis";
import type {
  CareerHistoryRow,
  SkillsAssessmentRow,
} from "@/lib/database.types";

const RESUME_BUCKET = "resumes";
const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_RESUME_MIMES = new Set([
  "application/pdf",
  "text/plain",
  "text/markdown",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

function sanitiseFilename(raw: string): string {
  return (
    raw
      .trim()
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .replace(/_{2,}/g, "_")
      .slice(0, 200) || "resume"
  );
}

async function getAuthenticatedProfileId(): Promise<string> {
  const cookieStore = await cookies();
  const supabase = createUserClient(cookieStore);
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error("Authentication required.");
  }
  return user.id;
}

export type CareerAnalyseResult =
  | {
      success: true;
      analysis: AnalysisResult;
      resumeId: string | null;
      analysisId: string;
      resumeName: string;
      analysedAt: string;
      historyEntry: CareerHistoryRow;
      assessment: SkillsAssessmentRow;
    }
  | {
      success: false;
      error: string;
      code?: "NOT_AUTHENTICATED" | "INVALID_INPUT" | "AI_NOT_CONFIGURED" | "AI_FAILED" | "DB_ERROR";
    };

export async function analyseAndSaveResumeAction(
  formData: FormData
): Promise<CareerAnalyseResult> {
  let profileId: string;
  try {
    profileId = await getAuthenticatedProfileId();
  } catch {
    return {
      success: false,
      error: "Please sign in to analyse and save your resume.",
      code: "NOT_AUTHENTICATED",
    };
  }

  const file = formData.get("file");
  const rawTextInput = String(formData.get("resumeText") ?? "").trim();
  const resumeNameInput = String(formData.get("resumeName") ?? "").trim();
  const targetRoleInput = String(formData.get("targetRole") ?? "").trim() || null;
  const pageCountRaw = formData.get("pageCount");
  const pageCount =
    pageCountRaw !== null && pageCountRaw !== "" && Number.isFinite(Number(pageCountRaw))
      ? Number(pageCountRaw)
      : null;

  let text = rawTextInput;
  let resumeName = resumeNameInput || "Pasted_Resume.txt";
  let resumeId: string | null = null;
  let storagePath: string | null = null;
  let fileBuffer: Buffer | null = null;
  let mimeType: string | null = null;
  let fileSize: number | null = null;

  // Validate uploaded file if present
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_RESUME_BYTES) {
      return {
        success: false,
        error: "Resume file exceeds the 5 MB size limit.",
        code: "INVALID_INPUT",
      };
    }

    const lowerName = file.name.toLowerCase();
    const validExt =
      lowerName.endsWith(".pdf") ||
      lowerName.endsWith(".txt") ||
      lowerName.endsWith(".md") ||
      lowerName.endsWith(".docx");

    if (!validExt && file.type && !ALLOWED_RESUME_MIMES.has(file.type)) {
      return {
        success: false,
        error: "Only PDF, DOCX, and TXT/MD resume files are supported.",
        code: "INVALID_INPUT",
      };
    }

    resumeName = file.name;
    mimeType = file.type || "application/octet-stream";
    fileSize = file.size;
    fileBuffer = Buffer.from(await file.arrayBuffer());

    // Server-side text fallback if client didn't extract text
    if (!text && lowerName.endsWith(".docx")) {
      try {
        const mammoth = await import("mammoth");
        const res = await mammoth.extractRawText({ buffer: fileBuffer });
        text = (res.value ?? "").trim();
      } catch {
        // handled below if still empty
      }
    } else if (!text && (lowerName.endsWith(".txt") || lowerName.endsWith(".md"))) {
      text = fileBuffer.toString("utf8").trim();
    } else if (!text && lowerName.endsWith(".pdf")) {
      // Scanned PDF OCR fallback via Gemini
      try {
        text = await ocrDocumentWithGemini({
          base64Data: fileBuffer.toString("base64"),
          mimeType: "application/pdf",
          prompt:
            "Extract all readable text from this resume PDF verbatim, preserving headings and bullet points. Do not add commentary.",
        });
      } catch {
        // handled below if still empty
      }
    }
  }

  if (!text || text.length < 30) {
    return {
      success: false,
      error:
        "Could not extract enough readable text from this resume. If it is a scanned PDF, ensure Gemini OCR is configured or paste your resume text.",
      code: "INVALID_INPUT",
    };
  }

  // Check AI configuration before storing
  const aiStatus = getAiConfigurationStatus();
  if (!aiStatus.geminiConfigured && !aiStatus.groqConfigured) {
    return {
      success: false,
      error:
        "AI resume analysis is not configured. Please set GEMINI_API_KEY or GROQ_API_KEY in your server environment.",
      code: "AI_NOT_CONFIGURED",
    };
  }

  // Run AI analysis (Gemini primary -> Groq fallback)
  let analysis: AnalysisResult;
  try {
    analysis = await analyseResumeWithAI({
      text,
      pageCount,
      targetRole: targetRoleInput,
    });
  } catch (err) {
    if (err instanceof AiServiceError) {
      return {
        success: false,
        error: err.message,
        code: err.code === "AI_NOT_CONFIGURED" ? "AI_NOT_CONFIGURED" : "AI_FAILED",
      };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "AI analysis failed. Please retry.",
      code: "AI_FAILED",
    };
  }

  const admin = createAdminClient();

  // Store file in private `resumes` bucket if a file was uploaded
  if (fileBuffer) {
    const { data: resumeRow, error: resumeInsertErr } = await admin
      .from("resumes")
      .insert({
        profile_id: profileId,
        file_name: resumeName,
        mime_type: mimeType,
        file_size_bytes: fileSize,
        storage_path: "__pending__",
        extracted_text: text.slice(0, 50000),
        page_count: pageCount,
        target_role: targetRoleInput,
      })
      .select("id")
      .single();

    if (resumeInsertErr || !resumeRow) {
      return {
        success: false,
        error:
          "Career database tables are not ready yet. Please apply the Career Supabase migration.",
        code: "DB_ERROR",
      };
    }

    resumeId = resumeRow.id as string;
    storagePath = `${profileId}/${resumeId}/${sanitiseFilename(resumeName)}`;

    const { error: uploadErr } = await admin.storage
      .from(RESUME_BUCKET)
      .upload(storagePath, fileBuffer, {
        contentType: mimeType ?? "application/octet-stream",
        upsert: false,
      });

    if (uploadErr) {
      await admin.from("resumes").delete().eq("id", resumeId);
      const isMissingBucket = /bucket/i.test(uploadErr.message);
      return {
        success: false,
        error: isMissingBucket
          ? `Private Storage bucket "${RESUME_BUCKET}" is not provisioned yet. Please run the Career migration.`
          : "Failed to upload resume file to private storage.",
        code: "DB_ERROR",
      };
    }

    await admin
      .from("resumes")
      .update({ storage_path: storagePath })
      .eq("id", resumeId);
  } else {
    // Pasted text resume record
    const { data: resumeRow, error: resumeInsertErr } = await admin
      .from("resumes")
      .insert({
        profile_id: profileId,
        file_name: resumeName,
        mime_type: "text/plain",
        file_size_bytes: Buffer.byteLength(text, "utf8"),
        storage_path: `pasted/${profileId}/${Date.now()}`,
        extracted_text: text.slice(0, 50000),
        page_count: pageCount,
        target_role: targetRoleInput,
      })
      .select("id")
      .single();

    if (resumeInsertErr || !resumeRow) {
      return {
        success: false,
        error:
          "Career database tables are not ready yet. Please apply the Career Supabase migration.",
        code: "DB_ERROR",
      };
    }
    resumeId = resumeRow.id as string;
  }

  // Save analysis
  const { data: analysisRow, error: analysisErr } = await admin
    .from("resume_analyses")
    .insert({
      resume_id: resumeId,
      profile_id: profileId,
      resume_name: resumeName,
      score: analysis.score,
      grade: analysis.grade,
      provider: analysis.engine,
      model: analysis.model ?? null,
      target_role: targetRoleInput,
      analysis: analysis as unknown as Record<string, unknown>,
    })
    .select("id, created_at")
    .single();

  if (analysisErr || !analysisRow) {
    return {
      success: false,
      error: "Failed to save resume analysis.",
      code: "DB_ERROR",
    };
  }

  const analysisId = analysisRow.id as string;
  const analysedAt = (analysisRow.created_at as string).slice(0, 10);

  const inResumeSkills = analysis.skills.filter((s) => s.inResume);
  const topSkill =
    [...inResumeSkills].sort((a, b) => b.level - a.level)[0]?.name ?? "—";

  // Save career history entry
  const { data: historyRow, error: historyErr } = await admin
    .from("career_history")
    .insert({
      profile_id: profileId,
      resume_id: resumeId,
      analysis_id: analysisId,
      resume_name: resumeName,
      score: analysis.score,
      skills_found: inResumeSkills.length,
      top_skill: topSkill,
      provider: analysis.engine,
    })
    .select("*")
    .single();

  if (historyErr || !historyRow) {
    return {
      success: false,
      error: "Failed to save career history.",
      code: "DB_ERROR",
    };
  }

  // Save skills assessment snapshot
  const technicalSkills = inResumeSkills.filter((s) => s.category === "technical");
  const softSkills = inResumeSkills.filter((s) => s.category === "soft");
  const toolSkills = inResumeSkills.filter((s) => s.category === "tool");
  const skillGaps = analysis.missingSkills ?? [];
  const recommendedSkills = analysis.missingSkills ?? [];

  const { data: assessmentRow, error: assessErr } = await admin
    .from("skills_assessments")
    .insert({
      profile_id: profileId,
      analysis_id: analysisId,
      target_role: targetRoleInput,
      technical_skills: technicalSkills,
      soft_skills: softSkills,
      tool_skills: toolSkills,
      skill_gaps: skillGaps,
      recommended_skills: recommendedSkills,
      self_assessed_skills: [],
      readiness_score: analysis.score,
      notes: analysis.readinessSummary ?? null,
    })
    .select("*")
    .single();

  if (assessErr || !assessmentRow) {
    return {
      success: false,
      error: "Failed to save skills assessment.",
      code: "DB_ERROR",
    };
  }

  return {
    success: true,
    analysis,
    resumeId,
    analysisId,
    resumeName,
    analysedAt,
    historyEntry: historyRow as CareerHistoryRow,
    assessment: assessmentRow as SkillsAssessmentRow,
  };
}

export async function saveSkillsAssessmentAction(input: {
  targetRole: string | null;
  selfAssessedSkills: Array<{ name: string; category: "technical" | "tool" | "soft"; level: number }>;
  notes?: string | null;
}): Promise<
  | { success: true; assessment: SkillsAssessmentRow }
  | { success: false; error: string }
> {
  let profileId: string;
  try {
    profileId = await getAuthenticatedProfileId();
  } catch {
    return { success: false, error: "Authentication required." };
  }

  const admin = createAdminClient();
  const technical = input.selfAssessedSkills.filter((s) => s.category === "technical");
  const soft = input.selfAssessedSkills.filter((s) => s.category === "soft");
  const tool = input.selfAssessedSkills.filter((s) => s.category === "tool");

  const avgLevel =
    input.selfAssessedSkills.length > 0
      ? Math.round(
          input.selfAssessedSkills.reduce((a, b) => a + b.level, 0) /
            input.selfAssessedSkills.length
        )
      : null;

  const { data, error } = await admin
    .from("skills_assessments")
    .insert({
      profile_id: profileId,
      target_role: input.targetRole?.trim() || null,
      technical_skills: technical,
      soft_skills: soft,
      tool_skills: tool,
      skill_gaps: [],
      recommended_skills: [],
      self_assessed_skills: input.selfAssessedSkills,
      readiness_score: avgLevel,
      notes: input.notes?.trim() || null,
    })
    .select("*")
    .single();

  if (error || !data) {
    return { success: false, error: "Failed to save skills assessment." };
  }

  return { success: true, assessment: data as SkillsAssessmentRow };
}
