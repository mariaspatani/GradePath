"use server";

/**
 * src/lib/actions/academicActions.ts
 *
 * Server Actions for Current Semester dynamic subjects & internal marks entry.
 * Ownership is always derived from the server-side session cookie.
 */

import { cookies } from "next/headers";
import { GoogleGenAI } from "@google/genai";
import { createClient as createUserClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { getAiConfigurationStatus } from "@/lib/ai/provider";
import type {
  AssessmentCategory,
  AssessmentComponentEntry,
  CurrentSubject,
} from "@/lib/types";

async function getAuthenticatedProfileId(): Promise<string> {
  const cookieStore = await cookies();
  const supabase = createUserClient(cookieStore);
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Authentication required.");
  return user.id;
}

export async function saveCurrentSubjectAction(input: {
  semesterNumber: number;
  subject: CurrentSubject;
}): Promise<{ success: true; courseResultId: string } | { success: false; error: string }> {
  let profileId: string;
  try {
    profileId = await getAuthenticatedProfileId();
  } catch {
    return { success: false, error: "Authentication required." };
  }

  const semNum = input.semesterNumber;
  if (!Number.isInteger(semNum) || semNum < 1 || semNum > 20) {
    return { success: false, error: "Semester number must be between 1 and 20." };
  }

  const sub = input.subject;
  if (!sub.code.trim() || !sub.name.trim()) {
    return { success: false, error: "Subject code and name are required." };
  }
  if (!Number.isFinite(sub.credits) || sub.credits <= 0) {
    return { success: false, error: "Credits must be greater than 0." };
  }

  const admin = createAdminClient();

  // 1. Find or create draft semester_results row for current semester
  const { data: existingSem } = await admin
    .from("semester_results")
    .select("id")
    .eq("profile_id", profileId)
    .eq("semester_number", semNum)
    .neq("result_type", "verified")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let semesterResultId = existingSem?.id as string | undefined;

  if (!semesterResultId) {
    const { data: newSem, error: semErr } = await admin
      .from("semester_results")
      .insert({
        profile_id: profileId,
        semester_number: semNum,
        entry_source: "manual",
        result_type: "draft",
      })
      .select("id")
      .single();

    if (semErr || !newSem) {
      return { success: false, error: semErr?.message ?? "Failed to create semester draft." };
    }
    semesterResultId = newSem.id as string;
  }

  // 2. Insert or update course_results row
  let courseResultId = sub.id;
  if (courseResultId) {
    const { error: updErr } = await admin
      .from("course_results")
      .update({
        course_code: sub.code.trim(),
        course_title: sub.name.trim(),
        credits: sub.credits,
      })
      .eq("id", courseResultId)
      .eq("profile_id", profileId);

    if (updErr) return { success: false, error: updErr.message };
  } else {
    const { data: newCourse, error: cErr } = await admin
      .from("course_results")
      .insert({
        semester_result_id: semesterResultId,
        profile_id: profileId,
        course_code: sub.code.trim(),
        course_title: sub.name.trim(),
        credits: sub.credits,
        result_status: "not_applicable",
        entry_source: "manual",
        result_type: "draft",
      })
      .select("id")
      .single();

    if (cErr || !newCourse) {
      return { success: false, error: cErr?.message ?? "Failed to save subject." };
    }
    courseResultId = newCourse.id as string;
  }

  // 3. Upsert current_marks slots (keep all assessment categories separate)
  const slots: Array<{
    component_code: string;
    entry_type: "actual" | "expected";
    obtained: number | null | undefined;
    max: number | undefined;
    defaultMax: number;
    notes?: string;
  }> = [
    {
      component_code: "INTERNAL",
      entry_type: "actual",
      obtained: sub.internalMark,
      max: sub.internalMax,
      defaultMax: 50,
      notes: "Internal Marks",
    },
    {
      component_code: "SERIES_1",
      entry_type: "actual",
      obtained: sub.series1,
      max: sub.series1Max,
      defaultMax: 30,
      notes: "Sessional Exams — Series Exam 1",
    },
    {
      component_code: "SERIES_2",
      entry_type: "actual",
      obtained: sub.series2,
      max: sub.series2Max,
      defaultMax: 30,
      notes: "Sessional Exams — Series Exam 2",
    },
    {
      component_code: "ASSIGNMENT",
      entry_type: "actual",
      obtained: sub.assignmentMark,
      max: sub.assignmentMax,
      defaultMax: 10,
      notes: "Assignments",
    },
    {
      component_code: "ATTENDANCE",
      entry_type: "actual",
      obtained: sub.attendanceMark,
      max: sub.attendanceMax,
      defaultMax: 10,
      notes: "Attendance",
    },
    {
      component_code: "EXTERNAL",
      entry_type: "expected",
      obtained: sub.expectedExternal,
      max: sub.externalMax,
      defaultMax: Math.max(0, 100 - (sub.internalMax ?? 50)),
      notes: "Expected External",
    },
  ];

  // Also persist any extra extracted components (Module Test, Lab Evaluation, Seminar, etc.)
  if (Array.isArray(sub.components)) {
    for (const comp of sub.components) {
      if (comp.marksObtained == null || !comp.componentCode) continue;
      if (
        slots.some(
          (s) => s.component_code === comp.componentCode && s.entry_type === "actual"
        )
      ) {
        continue;
      }
      slots.push({
        component_code: comp.componentCode,
        entry_type: "actual",
        obtained: comp.marksObtained,
        max: comp.maximumMarks ?? 50,
        defaultMax: 50,
        notes: `${comp.category} — ${comp.componentName}`,
      });
    }
  }

  for (const s of slots) {
    if (s.obtained === null || s.obtained === undefined) continue;
    const maxMarks = s.max && s.max > 0 ? s.max : s.defaultMax;
    const obtained = Math.max(0, Math.min(s.obtained, maxMarks));
    const { error: mErr } = await admin.from("current_marks").upsert(
      {
        profile_id: profileId,
        course_result_id: courseResultId,
        component_code: s.component_code,
        entry_type: s.entry_type,
        marks_obtained: obtained,
        maximum_marks: maxMarks,
        notes: s.notes ?? null,
      },
      { onConflict: "course_result_id,component_code,entry_type" }
    );
    if (mErr) return { success: false, error: mErr.message };
  }

  return { success: true, courseResultId };
}

export async function deleteCurrentSubjectAction(
  courseResultId: string
): Promise<{ success: boolean; error?: string }> {
  let profileId: string;
  try {
    profileId = await getAuthenticatedProfileId();
  } catch {
    return { success: false, error: "Authentication required." };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("course_results")
    .delete()
    .eq("id", courseResultId)
    .eq("profile_id", profileId);

  if (error) return { success: false, error: error.message };
  return { success: true };
}

export interface ExtractedInternalSubject {
  subjectCode: string;
  subjectName: string;
  semester: number | null;
  credits: number;
  creditsConfirmed: boolean;
  creditSource: "curriculum" | "manual" | "missing";
  components: AssessmentComponentEntry[];
}

export interface InternalMarksheetExtraction {
  presentCategories: string[];
  hasInternalMarks: boolean;
  subjects: ExtractedInternalSubject[];
}

function normalizeCode(code: string): string {
  return code.trim().toUpperCase().replace(/[\s\-_]+/g, "");
}

function toComponentCode(category: AssessmentCategory, componentName: string): string {
  const lowName = componentName.toLowerCase();
  if (category === "Sessional Exams") {
    if (/2|ii|second/.test(lowName)) return "SERIES_2";
    return "SERIES_1";
  }
  switch (category) {
    case "Internal Marks":
      return "INTERNAL";
    case "Module Test":
      return "MODULE_TEST";
    case "Assignments":
      return "ASSIGNMENT";
    case "Tutorials":
      return "TUTORIAL";
    case "Seminars":
      return "SEMINAR";
    case "Class Projects":
      return "CLASS_PROJECT";
    case "Projects":
      return "PROJECT";
    case "Self Study":
      return "SELF_STUDY";
    case "Lab Evaluation":
      return "LAB_EVALUATION";
    case "Lab Internal Test":
      return "LAB_INTERNAL_TEST";
    default:
      return (
        componentName
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9]+/g, "_")
          .slice(0, 32) || "OTHER"
      );
  }
}

function normalizeCategory(raw: unknown): AssessmentCategory {
  const s = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (s.includes("sessional") || s.includes("series")) return "Sessional Exams";
  if (s.includes("module")) return "Module Test";
  if (s.includes("class project")) return "Class Projects";
  if (s.includes("project")) return "Projects";
  if (s.includes("assignment")) return "Assignments";
  if (s.includes("tutorial")) return "Tutorials";
  if (s.includes("seminar")) return "Seminars";
  if (s.includes("self study") || s.includes("self-study")) return "Self Study";
  if (s.includes("lab internal")) return "Lab Internal Test";
  if (s.includes("lab eval")) return "Lab Evaluation";
  if (s.includes("internal")) return "Internal Marks";
  return "Other";
}

function getGeminiKeys(): string[] {
  const keys: string[] = [];
  if (process.env.GEMINI_API_KEY?.trim()) keys.push(process.env.GEMINI_API_KEY.trim());
  if (process.env.GEMINI_API_KEYS?.trim()) {
    for (const k of process.env.GEMINI_API_KEYS.split(",")) {
      const t = k.trim();
      if (t && !keys.includes(t)) keys.push(t);
    }
  }
  return keys;
}

const INTERNAL_MARKSHEET_PROMPT = `Extract all assessment marks from this academic internal/sessional marksheet.
IMPORTANT RULES:
1. Keep every assessment category STRICTLY SEPARATE:
   - "Sessional Exams" (extract Series Exam 1 and Series Exam 2 as separate entries!)
   - "Module Test"
   - "Class Projects"
   - "Projects"
   - "Assignments"
   - "Tutorials"
   - "Seminars"
   - "Self Study"
   - "Internal Marks" (ONLY if an explicit Internal Marks / Total Internal section exists in the document!)
   - "Lab Evaluation"
   - "Lab Internal Test"
2. NEVER treat Sessional Exams as Internal Marks, and NEVER invent or calculate Internal Marks if they are not explicitly printed in the document.
3. Do NOT guess or invent course credits.
Return ONLY valid JSON matching this exact schema:
{
  "entries": [
    {
      "subjectCode": string,
      "subjectName": string,
      "semester": number | null,
      "category": "Sessional Exams" | "Module Test" | "Class Projects" | "Projects" | "Assignments" | "Tutorials" | "Seminars" | "Self Study" | "Internal Marks" | "Lab Evaluation" | "Lab Internal Test" | "Other",
      "componentName": string,
      "maximumMarks": number | null,
      "marksObtained": number | null
    }
  ]
}`;

export async function extractInternalMarksheetAction(
  formData: FormData
): Promise<
  | { success: true; extraction: InternalMarksheetExtraction }
  | { success: false; error: string }
> {
  let profileId: string;
  try {
    profileId = await getAuthenticatedProfileId();
  } catch {
    return { success: false, error: "Authentication required." };
  }

  const aiStatus = getAiConfigurationStatus();
  if (!aiStatus.geminiConfigured) {
    return {
      success: false,
      error: "Internal marksheet extraction requires GEMINI_API_KEY on the server.",
    };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { success: false, error: "Please select a valid marksheet file." };
  }
  if (file.size > 10 * 1024 * 1024) {
    return { success: false, error: "File exceeds the 10 MB limit." };
  }

  const allowed = new Set([
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
  ]);
  if (file.type && !allowed.has(file.type)) {
    return {
      success: false,
      error: "Only PDF, JPEG, PNG, and WebP files are supported.",
    };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const base64Data = buffer.toString("base64");
  const mimeType = file.type || "application/pdf";

  const keys = getGeminiKeys();
  let parsed: Record<string, unknown> | null = null;
  let lastErr: unknown = null;

  for (const apiKey of keys) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          { inlineData: { mimeType, data: base64Data } },
          { text: INTERNAL_MARKSHEET_PROMPT },
        ],
        config: {
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      });
      const text = response.text?.trim();
      if (!text) throw new Error("Empty extraction response.");
      const cleaned = text
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();
      parsed = JSON.parse(cleaned) as Record<string, unknown>;
      break;
    } catch (err) {
      lastErr = err;
    }
  }

  if (!parsed) {
    return {
      success: false,
      error:
        lastErr instanceof Error
          ? `Extraction failed (${lastErr.message}). You can enter marks manually.`
          : "Extraction failed. You can enter marks manually.",
    };
  }

  // Fetch curriculum credits for exact subject code matching (NEVER invent default credits!)
  const admin = createAdminClient();
  const { data: academicProfile } = await admin
    .from("student_academic_profiles")
    .select("curriculum_version_id, current_semester")
    .eq("profile_id", profileId)
    .eq("is_active", true)
    .maybeSingle();

  const curriculumCreditMap = new Map<string, { credits: number; title: string }>();
  if (academicProfile?.curriculum_version_id && academicProfile.current_semester) {
    const { data: semRow } = await admin
      .from("semesters")
      .select("id")
      .eq("number", academicProfile.current_semester)
      .maybeSingle();

    if (semRow?.id) {
      const { data: ccRows } = await admin
        .from("curriculum_courses")
        .select("credits, course:courses(code, title)")
        .eq("curriculum_version_id", academicProfile.curriculum_version_id)
        .eq("semester_id", semRow.id);

      for (const cc of ccRows ?? []) {
        const courseObj = Array.isArray(cc.course) ? cc.course[0] : cc.course;
        if (courseObj?.code) {
          curriculumCreditMap.set(normalizeCode(courseObj.code), {
            credits: Number(cc.credits) || 0,
            title: courseObj.title || courseObj.code,
          });
        }
      }
    }
  }

  const rawEntries = Array.isArray(parsed.entries) ? parsed.entries : [];
  const numOrNull = (v: unknown) =>
    typeof v === "number" && Number.isFinite(v) ? v : null;

  const subjectMap = new Map<string, ExtractedInternalSubject>();
  const presentCategoriesSet = new Set<string>();
  let hasInternalMarks = false;

  for (const item of rawEntries) {
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const subjectCode = typeof o.subjectCode === "string" ? o.subjectCode.trim() : "";
    const subjectName = typeof o.subjectName === "string" ? o.subjectName.trim() : "";
    if (!subjectCode && !subjectName) continue;

    const category = normalizeCategory(o.category);
    const componentName =
      typeof o.componentName === "string" && o.componentName.trim()
        ? o.componentName.trim()
        : category;
    const componentCode = toComponentCode(category, componentName);
    const maximumMarks = numOrNull(o.maximumMarks);
    const marksObtained = numOrNull(o.marksObtained);

    presentCategoriesSet.add(category);
    if (category === "Internal Marks" && marksObtained != null) {
      hasInternalMarks = true;
    }

    const normKey = normalizeCode(subjectCode || subjectName);
    let subj = subjectMap.get(normKey);
    if (!subj) {
      const currMatch = subjectCode
        ? curriculumCreditMap.get(normalizeCode(subjectCode))
        : undefined;

      subj = {
        subjectCode: subjectCode || "UNKNOWN",
        subjectName: currMatch?.title ?? (subjectName || subjectCode || "Subject"),
        semester: typeof o.semester === "number" ? o.semester : null,
        credits: currMatch ? currMatch.credits : 0,
        creditsConfirmed: Boolean(currMatch && currMatch.credits > 0),
        creditSource: currMatch && currMatch.credits > 0 ? "curriculum" : "missing",
        components: [],
      };
      subjectMap.set(normKey, subj);
    }

    subj.components.push({
      category,
      componentName,
      componentCode,
      maximumMarks,
      marksObtained,
      status: marksObtained != null ? "present" : "missing",
    });
  }

  return {
    success: true,
    extraction: {
      presentCategories: Array.from(presentCategoriesSet),
      hasInternalMarks,
      subjects: Array.from(subjectMap.values()),
    },
  };
}

export async function saveCurrentSemesterBatchAction(input: {
  semesterNumber: number;
  subjects: CurrentSubject[];
}): Promise<{ success: boolean; error?: string }> {
  for (const sub of input.subjects) {
    const res = await saveCurrentSubjectAction({
      semesterNumber: input.semesterNumber,
      subject: sub,
    });
    if (!res.success) return { success: false, error: res.error };
  }
  return { success: true };
}

export interface SavedPredictionSubject {
  code: string;
  name: string;
  credits: number;
  internalObtained: number;
  internalMax: number;
  expectedExternal: number;
  externalMax: number;
  totalObtained: number;
  totalMax: number;
  predictedGrade: string;
  predictedGradePoint: number;
}

export interface SavePredictionInput {
  semesterNumber: number;
  predictedSgpa: number;
  projectedCgpa: number | null;
  totalCredits: number;
  subjects: SavedPredictionSubject[];
  rawSubjects: CurrentSubject[];
  scenarioId?: string | null;
  label?: string;
}

export async function saveCurrentPredictionAction(
  input: SavePredictionInput
): Promise<
  | { success: true; scenarioId: string; savedAt: string }
  | { success: false; error: string }
> {
  let profileId: string;
  try {
    profileId = await getAuthenticatedProfileId();
  } catch {
    return { success: false, error: "Authentication required." };
  }

  if (!input.subjects.length) {
    return { success: false, error: "No subjects available to save." };
  }
  if (!Number.isFinite(input.predictedSgpa)) {
    return { success: false, error: "Predicted SGPA is incomplete." };
  }

  // 1. Persist expected external & internal marks to current_marks (never touching verified results)
  for (const raw of input.rawSubjects) {
    const res = await saveCurrentSubjectAction({
      semesterNumber: input.semesterNumber,
      subject: raw,
    });
    if (!res.success) {
      return { success: false, error: res.error };
    }
  }

  const admin = createAdminClient();
  const savedAt = new Date().toISOString();
  const scenarioName =
    input.label?.trim() ||
    `Semester ${input.semesterNumber} Prediction`;

  const inputSnapshot = {
    semesterNumber: input.semesterNumber,
    subjects: input.subjects.map((s) => ({
      code: s.code,
      name: s.name,
      credits: s.credits,
      internalObtained: s.internalObtained,
      internalMax: s.internalMax,
      expectedExternal: s.expectedExternal,
      externalMax: s.externalMax,
    })),
  };

  const outputSnapshot = {
    estimateOnly: true,
    semesterNumber: input.semesterNumber,
    predictedSgpa: input.predictedSgpa,
    projectedCgpa: input.projectedCgpa,
    totalCredits: input.totalCredits,
    savedAt,
    subjects: input.subjects,
  };

  if (input.scenarioId) {
    const { data, error } = await admin
      .from("scenarios")
      .update({
        name: scenarioName,
        input_snapshot: inputSnapshot,
        output_snapshot: outputSnapshot,
        engine_version: "current-sem-prediction-v1",
      })
      .eq("id", input.scenarioId)
      .eq("profile_id", profileId)
      .select("id, updated_at")
      .single();

    if (error || !data) {
      return {
        success: false,
        error: error?.message ?? "Failed to update saved prediction.",
      };
    }
    return {
      success: true,
      scenarioId: data.id as string,
      savedAt: (data.updated_at as string) || savedAt,
    };
  }

  const { data, error } = await admin
    .from("scenarios")
    .insert({
      profile_id: profileId,
      name: scenarioName,
      color: "#7B83E8",
      input_snapshot: inputSnapshot,
      output_snapshot: outputSnapshot,
      engine_version: "current-sem-prediction-v1",
      is_active: true,
    })
    .select("id, created_at")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: error?.message ?? "Failed to save prediction.",
    };
  }

  return {
    success: true,
    scenarioId: data.id as string,
    savedAt: (data.created_at as string) || savedAt,
  };
}
