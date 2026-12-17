/**
 * src/lib/data/scenarios.ts
 *
 * Data access for scenarios — saved prediction scenarios. Each row stores an
 * input/output snapshot so an earlier calculation can be reproduced.
 *
 * Ownership is enforced by RLS (profile_id = auth.uid()). See
 * supabase/migrations/20250101000003_student_data_tables.sql.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Scenario } from "@/lib/database.types";
import { resolveClient, currentUserId, ok, fail, type DataResult } from "./shared";

export interface ScenarioInput {
  name: string;
  /** Optional link to the semester result this scenario explores. */
  semester_result_id?: string | null;
  color?: string | null;
  input_snapshot?: Record<string, unknown>;
  output_snapshot?: Record<string, unknown>;
  engine_version?: string | null;
  is_active?: boolean;
}

export async function listScenarios(
  client?: SupabaseClient
): Promise<DataResult<Scenario[]>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("scenarios")
    .select("*")
    .eq("profile_id", uid)
    .order("created_at", { ascending: false });

  if (error) return fail(error.message);
  return ok((data ?? []) as Scenario[]);
}

export async function getScenario(
  id: string,
  client?: SupabaseClient
): Promise<DataResult<Scenario>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("scenarios")
    .select("*")
    .eq("id", id)
    .eq("profile_id", uid)
    .maybeSingle();

  if (error) return fail(error.message);
  if (!data) return fail("Scenario not found.");
  return ok(data as Scenario);
}

export async function createScenario(
  input: ScenarioInput,
  client?: SupabaseClient
): Promise<DataResult<Scenario>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  if (!input.name?.trim()) return fail("A scenario name is required.");

  const { data, error } = await sb
    .from("scenarios")
    .insert({ ...input, profile_id: uid })
    .select("*")
    .single();

  if (error) return fail(error.message);
  return ok(data as Scenario);
}

export async function updateScenario(
  id: string,
  patch: Partial<ScenarioInput>,
  client?: SupabaseClient
): Promise<DataResult<Scenario>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { data, error } = await sb
    .from("scenarios")
    .update(patch)
    .eq("id", id)
    .eq("profile_id", uid)
    .select("*")
    .single();

  if (error) return fail(error.message);
  return ok(data as Scenario);
}

export async function deleteScenario(
  id: string,
  client?: SupabaseClient
): Promise<DataResult<{ id: string }>> {
  const sb = resolveClient(client);
  const uid = await currentUserId(sb);
  if (!uid) return fail("Authentication required.");

  const { error } = await sb
    .from("scenarios")
    .delete()
    .eq("id", id)
    .eq("profile_id", uid);

  if (error) return fail(error.message);
  return ok({ id });
}
