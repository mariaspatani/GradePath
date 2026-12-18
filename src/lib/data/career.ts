/**
 * src/lib/data/career.ts
 *
 * RLS-scoped data access for Career Intelligence tables:
 *   • resumes
 *   • resume_analyses
 *   • career_history
 *   • skills_assessments
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  CareerHistoryRow,
  ResumeAnalysisRow,
  ResumeRow,
  SkillsAssessmentRow,
} from "@/lib/database.types";
import { resolveClient, currentUserId, ok, fail, type DataResult } from "./shared";

export async function listResumes(
  client?: SupabaseClient
): Promise<DataResult<ResumeRow[]>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("resumes")
    .select("*")
    .eq("profile_id", uid)
    .order("created_at", { ascending: false });

  if (error) return fail(error.message);
  return ok((data ?? []) as ResumeRow[]);
}

export async function getLatestResumeAnalysis(
  client?: SupabaseClient
): Promise<DataResult<ResumeAnalysisRow | null>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("resume_analyses")
    .select("*")
    .eq("profile_id", uid)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) return fail(error.message);
  return ok((data ?? null) as ResumeAnalysisRow | null);
}

export async function listResumeAnalyses(
  client?: SupabaseClient
): Promise<DataResult<ResumeAnalysisRow[]>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("resume_analyses")
    .select("*")
    .eq("profile_id", uid)
    .order("created_at", { ascending: false });

  if (error) return fail(error.message);
  return ok((data ?? []) as ResumeAnalysisRow[]);
}

export async function listCareerHistory(
  client?: SupabaseClient
): Promise<DataResult<CareerHistoryRow[]>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("career_history")
    .select("*")
    .eq("profile_id", uid)
    .order("created_at", { ascending: false });

  if (error) return fail(error.message);
  return ok((data ?? []) as CareerHistoryRow[]);
}

export async function listSkillsAssessments(
  client?: SupabaseClient
): Promise<DataResult<SkillsAssessmentRow[]>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("skills_assessments")
    .select("*")
    .eq("profile_id", uid)
    .order("created_at", { ascending: false });

  if (error) return fail(error.message);
  return ok((data ?? []) as SkillsAssessmentRow[]);
}
