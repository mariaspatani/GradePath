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
import type { CurrentSubject } from "@/lib/types";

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

  // 3. Upsert current_marks slots
  const slots: Array<{
    component_code: string;
    entry_type: "actual" | "expected";
    obtained: number | null | undefined;
    max: number | undefined;
    defaultMax: number;
  }> = [
    {
      component_code: "INTERNAL",
      entry_type: "actual",
      obtained: sub.internalMark,
      max: sub.internalMax,
      defaultMax: 50,
    },
    {
      component_code: "SERIES_1",
      entry_type: "actual",
      obtained: sub.series1,
      max: sub.series1Max,
      defaultMax: 30,
    },
    {
      component_code: "SERIES_2",
      entry_type: "actual",
      obtained: sub.series2,
      max: sub.series2Max,
      defaultMax: 30,
    },
    {
      component_code: "ASSIGNMENT",
      entry_type: "actual",
      obtained: sub.assignmentMark,
      max: sub.assignmentMax,
      defaultMax: 10,
    },
    {
      component_code: "ATTENDANCE",
      entry_type: "actual",
      obtained: sub.attendanceMark,
      max: sub.attendanceMax,
      defaultMax: 10,
    },
    {
      component_code: "EXTERNAL",
      entry_type: "expected",
      obtained: sub.expectedExternal,
      max: sub.externalMax,
      defaultMax: 100,
    },
  ];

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

export interface ExtractedInternalMarkRow {
  code: string;
  name: string;
  internalMark: number | null;
  internalMax: number | null;
  series1: number | null;
  series1Max: number | null;
  series2: number | null;
  series2Max: number | null;
  assignmentMark: number | null;
  assignmentMax: number | null;
  attendanceMark: number | null;
  attendanceMax: number | null;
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

const INTERNAL_MARKSHEET_PROMPT = `Extract internal assessment / sessional marks from this student marksheet.
Return ONLY valid JSON matching this exact schema (use null if a field is not visible — never invent marks):
{
  "courses": [
    {
      "code": string,
      "name": string,
      "internalMark": number | null,
      "internalMax": number | null,
      "series1": number | null,
      "series1Max": number | null,
      "series2": number | null,
      "series2Max": number | null,
      "assignmentMark": number | null,
      "assignmentMax": number | null,
      "attendanceMark": number | null,
      "attendanceMax": number | null
    }
  ]
}`;

export async function extractInternalMarksheetAction(
  formData: FormData
): Promise<
  | { success: true; rows: ExtractedInternalMarkRow[] }
  | { success: false; error: string }
> {
  try {
    await getAuthenticatedProfileId();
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

  const rawCourses = Array.isArray(parsed.courses) ? parsed.courses : [];
  const numOrNull = (v: unknown) =>
    typeof v === "number" && Number.isFinite(v) ? v : null;

  const rows: ExtractedInternalMarkRow[] = rawCourses
    .map((item: unknown): ExtractedInternalMarkRow | null => {
      if (!item || typeof item !== "object") return null;
      const o = item as Record<string, unknown>;
      const code = typeof o.code === "string" ? o.code.trim() : "";
      const name = typeof o.name === "string" ? o.name.trim() : "";
      if (!code && !name) return null;
      return {
        code: code || "COURSE",
        name: name || code || "Course",
        internalMark: numOrNull(o.internalMark),
        internalMax: numOrNull(o.internalMax),
        series1: numOrNull(o.series1),
        series1Max: numOrNull(o.series1Max),
        series2: numOrNull(o.series2),
        series2Max: numOrNull(o.series2Max),
        assignmentMark: numOrNull(o.assignmentMark),
        assignmentMax: numOrNull(o.assignmentMax),
        attendanceMark: numOrNull(o.attendanceMark),
        attendanceMax: numOrNull(o.attendanceMax),
      };
    })
    .filter((x): x is ExtractedInternalMarkRow => x !== null);

  return { success: true, rows };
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
