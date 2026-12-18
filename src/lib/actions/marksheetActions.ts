"use server";

/**
 * src/lib/actions/marksheetActions.ts
 *
 * Server Actions for Academic marksheet result extraction (via Gemini OCR/Vision)
 * and student-verified confirmation into semester_results + course_results.
 */

import { cookies } from "next/headers";
import { GoogleGenAI } from "@google/genai";
import { createClient as createUserClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { getAiConfigurationStatus } from "@/lib/ai/provider";
import type { ResultStatus, Upload, UploadStatus } from "@/lib/database.types";

const BUCKET = "marksheets";

export interface ExtractedMarksheetCourse {
  code: string;
  name: string;
  credits: number;
  internalMarks: number | null;
  externalMarks: number | null;
  totalMarks: number | null;
  grade: string;
  gradePoint: number | null;
  resultStatus: ResultStatus;
}

export interface ExtractedMarksheetData {
  university: string | null;
  programme: string | null;
  semesterNumber: number | null;
  sgpa: number | null;
  courses: ExtractedMarksheetCourse[];
}

export type ExtractMarksheetResult =
  | { success: true; extracted: ExtractedMarksheetData }
  | { success: false; error: string };

export type ConfirmMarksheetResult =
  | { success: true; semesterResultId: string }
  | { success: false; error: string };

async function getAuthenticatedProfileId(): Promise<string> {
  const cookieStore = await cookies();
  const userClient = createUserClient(cookieStore);
  const {
    data: { user },
    error,
  } = await userClient.auth.getUser();
  if (error || !user) throw new Error("Authentication required.");
  return user.id;
}

function getGeminiKeys(): string[] {
  const keys: string[] = [];
  if (process.env.GEMINI_API_KEY?.trim()) {
    keys.push(process.env.GEMINI_API_KEY.trim());
  }
  if (process.env.GEMINI_API_KEYS?.trim()) {
    for (const k of process.env.GEMINI_API_KEYS.split(",")) {
      const t = k.trim();
      if (t && !keys.includes(t)) keys.push(t);
    }
  }
  return keys;
}

const MARKSHEET_PROMPT = `Extract the academic marksheet/grade card details from this document.
Return ONLY valid JSON matching this exact schema (use null if a field is not visible on the marksheet — do NOT guess or invent values):
{
  "university": string | null,
  "programme": string | null,
  "semesterNumber": number | null,
  "sgpa": number | null,
  "courses": [
    {
      "code": string,
      "name": string,
      "credits": number,
      "internalMarks": number | null,
      "externalMarks": number | null,
      "totalMarks": number | null,
      "grade": string,
      "gradePoint": number | null,
      "resultStatus": "pass" | "fail" | "absent" | "withheld" | "incomplete" | "exempted" | "not_applicable"
    }
  ]
}`;

export async function extractMarksheetAction(
  uploadId: string
): Promise<ExtractMarksheetResult> {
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
      error:
        "Marksheet OCR/extraction requires GEMINI_API_KEY on the server. You can still enter your results manually below.",
    };
  }

  const admin = createAdminClient();
  const { data: row, error: fetchErr } = await admin
    .from("uploads")
    .select("*")
    .eq("id", uploadId)
    .eq("profile_id", profileId)
    .single<Upload>();

  if (fetchErr || !row) {
    return { success: false, error: "Upload not found." };
  }

  if (!row.storage_path || row.storage_path === "__pending__") {
    return { success: false, error: "Uploaded file is not ready." };
  }

  await admin
    .from("uploads")
    .update({ status: "processing" satisfies UploadStatus, error_message: null })
    .eq("id", uploadId)
    .eq("profile_id", profileId);

  const { data: blob, error: dlErr } = await admin.storage
    .from(BUCKET)
    .download(row.storage_path);

  if (dlErr || !blob) {
    await admin
      .from("uploads")
      .update({
        status: "failed" satisfies UploadStatus,
        error_message: "Could not download file from storage.",
      })
      .eq("id", uploadId)
      .eq("profile_id", profileId);
    return { success: false, error: "Could not download marksheet file." };
  }

  const buffer = Buffer.from(await blob.arrayBuffer());
  const base64Data = buffer.toString("base64");
  const mimeType = row.mime_type || "application/pdf";

  const keys = getGeminiKeys();
  let parsed: Record<string, unknown> | null = null;
  let lastErr: unknown = null;

  for (const apiKey of keys) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
          { text: MARKSHEET_PROMPT },
        ],
        config: {
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      });
      const text = response.text?.trim();
      if (!text) throw new Error("Empty OCR response");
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
    const msg =
      lastErr instanceof Error ? lastErr.message : "Marksheet extraction failed.";
    await admin
      .from("uploads")
      .update({
        status: "failed" satisfies UploadStatus,
        error_message: msg,
      })
      .eq("id", uploadId)
      .eq("profile_id", profileId);
    return {
      success: false,
      error: `Extraction failed (${msg}). Please review or enter results manually.`,
    };
  }

  const rawCourses = Array.isArray(parsed.courses) ? parsed.courses : [];
  const courses: ExtractedMarksheetCourse[] = rawCourses
    .map((c: unknown): ExtractedMarksheetCourse | null => {
      if (!c || typeof c !== "object") return null;
      const obj = c as Record<string, unknown>;
      const code = typeof obj.code === "string" ? obj.code.trim() : "";
      const name = typeof obj.name === "string" ? obj.name.trim() : "";
      if (!code && !name) return null;
      const credits =
        typeof obj.credits === "number" && Number.isFinite(obj.credits)
          ? obj.credits
          : 0;
      const statusRaw = typeof obj.resultStatus === "string" ? obj.resultStatus : "pass";
      const validStatuses: ResultStatus[] = [
        "pass",
        "fail",
        "absent",
        "withheld",
        "incomplete",
        "exempted",
        "not_applicable",
      ];
      const resultStatus: ResultStatus = validStatuses.includes(statusRaw as ResultStatus)
        ? (statusRaw as ResultStatus)
        : "pass";
      return {
        code: code || "COURSE",
        name: name || code || "Course",
        credits,
        internalMarks:
          typeof obj.internalMarks === "number" ? obj.internalMarks : null,
        externalMarks:
          typeof obj.externalMarks === "number" ? obj.externalMarks : null,
        totalMarks:
          typeof obj.totalMarks === "number" ? obj.totalMarks : null,
        grade: typeof obj.grade === "string" ? obj.grade.trim() : "A",
        gradePoint:
          typeof obj.gradePoint === "number" ? obj.gradePoint : null,
        resultStatus,
      };
    })
    .filter((x): x is ExtractedMarksheetCourse => x !== null);

  const extracted: ExtractedMarksheetData = {
    university: typeof parsed.university === "string" ? parsed.university : null,
    programme: typeof parsed.programme === "string" ? parsed.programme : null,
    semesterNumber:
      typeof parsed.semesterNumber === "number"
        ? parsed.semesterNumber
        : row.semester_number,
    sgpa: typeof parsed.sgpa === "number" ? parsed.sgpa : null,
    courses,
  };

  await admin
    .from("uploads")
    .update({
      status: "needs_review" satisfies UploadStatus,
      ocr_output: extracted as unknown as Record<string, unknown>,
      error_message: null,
    })
    .eq("id", uploadId)
    .eq("profile_id", profileId);

  return { success: true, extracted };
}

export async function confirmMarksheetResultsAction(input: {
  uploadId: string;
  semesterNumber: number;
  sgpa: number | null;
  courses: ExtractedMarksheetCourse[];
}): Promise<ConfirmMarksheetResult> {
  let profileId: string;
  try {
    profileId = await getAuthenticatedProfileId();
  } catch {
    return { success: false, error: "Authentication required." };
  }

  if (!Number.isInteger(input.semesterNumber) || input.semesterNumber < 1 || input.semesterNumber > 20) {
    return { success: false, error: "Semester number must be between 1 and 20." };
  }
  if (!input.courses.length) {
    return { success: false, error: "Add at least one subject before saving." };
  }

  const admin = createAdminClient();

  const totalCredits = input.courses.reduce((a, c) => a + (c.credits || 0), 0);
  const pointsSum = input.courses.reduce(
    (a, c) => a + (c.credits || 0) * (c.gradePoint ?? 0),
    0
  );
  const computedSgpa =
    input.sgpa != null
      ? input.sgpa
      : totalCredits > 0
      ? Number((pointsSum / totalCredits).toFixed(3))
      : null;

  const { data: semRow, error: semErr } = await admin
    .from("semester_results")
    .insert({
      profile_id: profileId,
      semester_number: input.semesterNumber,
      sgpa_direct: computedSgpa,
      total_credits_direct: totalCredits > 0 ? totalCredits : null,
      entry_source: "ocr",
      result_type: "verified",
    })
    .select("id")
    .single();

  if (semErr || !semRow) {
    const isDuplicate = semErr?.code === "23505";
    return {
      success: false,
      error: isDuplicate
        ? `Verified results for Semester ${input.semesterNumber} already exist.`
        : semErr?.message ?? "Failed to save semester result.",
    };
  }

  const semesterResultId = semRow.id as string;

  const courseInserts = input.courses.map((c) => ({
    semester_result_id: semesterResultId,
    profile_id: profileId,
    course_code: c.code.trim(),
    course_title: c.name.trim(),
    credits: c.credits,
    grade: c.grade.trim(),
    grade_point: c.gradePoint,
    total_marks: c.totalMarks,
    result_status: c.resultStatus,
    entry_source: "ocr",
    result_type: "verified",
  }));

  const { error: courseErr } = await admin
    .from("course_results")
    .insert(courseInserts);

  if (courseErr) {
    await admin.from("semester_results").delete().eq("id", semesterResultId);
    return { success: false, error: courseErr.message };
  }

  await admin
    .from("uploads")
    .update({ status: "verified" satisfies UploadStatus })
    .eq("id", input.uploadId)
    .eq("profile_id", profileId);

  return { success: true, semesterResultId };
}
