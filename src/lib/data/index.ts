/**
 * src/lib/data/index.ts
 *
 * Barrel export for the GradePath Supabase data-access layer.
 *
 * Usage (client component / page):
 *
 *   import { listSemesterResults, getAcademicProfile } from "@/lib/data";
 *   const { data, error } = await listSemesterResults({ resultType: "verified" });
 *
 * Usage (server component / action): pass the SSR client explicitly —
 *   import { createClient } from "@/utils/supabase/server";
 *   import { cookies } from "next/headers";
 *   const cookieStore = await cookies();
 *   await getProfile(createClient(cookieStore));
 *
 * Every function returns a uniform `DataResult<T>` ({ data, error }).
 */

export type { DataResult } from "./shared";

export * from "./profiles";
export * from "./academicReference";
export * from "./results";
export * from "./marks";
export * from "./scenarios";
export * from "./uploads";
export * from "./career";
