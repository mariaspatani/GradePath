-- =============================================================================
-- Migration 006 · Row Level Security policies  (corrected)
-- =============================================================================
-- Changes from original 20250001000005:
--
--   [FIX-3] uploads policies redesigned for server-only record creation:
--
--     REMOVED: "uploads: students can insert their own rows"
--       Upload database records are now created exclusively by a trusted
--       Next.js Server Action using the Supabase service role. The student
--       never calls INSERT on this table directly. This eliminates any risk
--       of a student supplying a crafted storage_path at insert time.
--       See: src/lib/actions/uploadActions.ts (to be created).
--
--     KEPT: "uploads: students can read their own rows"
--       Students must be able to poll upload status and retrieve results.
--
--     REVISED: "uploads: students can update metadata of their own rows"
--       Students may update only: original_name, semester_number.
--       Status change is restricted to pending → archived (cancel) only.
--       All server-managed columns are enforced immutable by the BEFORE
--       UPDATE trigger uploads_protect_server_columns.
--
--   [FIX-3b] uploads_protect_server_columns trigger rewritten:
--
--     The trigger now uses a dual role guard:
--       1. current_user check: on Supabase, service-role sessions execute
--          as 'postgres'. Authenticated browser sessions execute as
--          'authenticated'. If current_user is not 'authenticated', all
--          column checks are skipped — the backend can update freely.
--       2. JWT presence check: auth.jwt() returns NULL when there is no
--          JWT (service-role, internal function, or migration context).
--          If auth.jwt() IS NULL, skip column checks.
--     Both checks must pass to enforce restrictions. This avoids blocking
--     the OCR backend regardless of which Supabase version or connection
--     type is used.
--
--   All other policies are identical to the previous migration.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Helper: is the current JWT holder an admin?
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
  returns boolean
  language sql
  security definer
  stable
  set search_path = public
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'app_role') = 'admin',
    false
  );
$$;

comment on function public.is_admin() is
  'Returns true if the current JWT has app_metadata.app_role = "admin".
   This claim MUST be set server-side via the Supabase Admin SDK.
   Students cannot set this claim from the browser.';

-- =============================================================================
-- ACADEMIC REFERENCE TABLES — read-only for authenticated students
-- =============================================================================

alter table public.universities enable row level security;

create policy "universities: authenticated users can read active universities"
  on public.universities for select
  to authenticated
  using (is_active = true);

create policy "universities: admins can manage all"
  on public.universities for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ──────────────────────────────────────────────────────────────────────────────
alter table public.programmes enable row level security;

create policy "programmes: authenticated users can read active programmes"
  on public.programmes for select
  to authenticated
  using (is_active = true);

create policy "programmes: admins can manage all"
  on public.programmes for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ──────────────────────────────────────────────────────────────────────────────
alter table public.departments enable row level security;

create policy "departments: authenticated users can read active departments"
  on public.departments for select
  to authenticated
  using (is_active = true);

create policy "departments: admins can manage all"
  on public.departments for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ──────────────────────────────────────────────────────────────────────────────
alter table public.regulations enable row level security;

create policy "regulations: authenticated users can read published regulations"
  on public.regulations for select
  to authenticated
  using (status = 'published');

create policy "regulations: admins can manage all"
  on public.regulations for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ──────────────────────────────────────────────────────────────────────────────
alter table public.curriculum_versions enable row level security;

create policy "curriculum_versions: authenticated users can read published"
  on public.curriculum_versions for select
  to authenticated
  using (status = 'published');

create policy "curriculum_versions: admins can manage all"
  on public.curriculum_versions for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ──────────────────────────────────────────────────────────────────────────────
alter table public.semesters enable row level security;

create policy "semesters: authenticated users can read"
  on public.semesters for select
  to authenticated
  using (true);

create policy "semesters: admins can manage all"
  on public.semesters for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ──────────────────────────────────────────────────────────────────────────────
alter table public.courses enable row level security;

create policy "courses: authenticated users can read"
  on public.courses for select
  to authenticated
  using (true);

create policy "courses: admins can manage all"
  on public.courses for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ──────────────────────────────────────────────────────────────────────────────
alter table public.curriculum_courses enable row level security;

create policy "curriculum_courses: authenticated users can read published"
  on public.curriculum_courses for select
  to authenticated
  using (
    exists (
      select 1 from public.curriculum_versions cv
      where cv.id = curriculum_version_id
        and cv.status = 'published'
    )
  );

create policy "curriculum_courses: admins can manage all"
  on public.curriculum_courses for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ──────────────────────────────────────────────────────────────────────────────
alter table public.assessment_schemes enable row level security;

create policy "assessment_schemes: authenticated users can read published"
  on public.assessment_schemes for select
  to authenticated
  using (status = 'published');

create policy "assessment_schemes: admins can manage all"
  on public.assessment_schemes for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ──────────────────────────────────────────────────────────────────────────────
alter table public.assessment_components enable row level security;

create policy "assessment_components: authenticated users can read published scheme components"
  on public.assessment_components for select
  to authenticated
  using (
    exists (
      select 1 from public.assessment_schemes s
      where s.id = assessment_scheme_id
        and s.status = 'published'
    )
  );

create policy "assessment_components: admins can manage all"
  on public.assessment_components for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ──────────────────────────────────────────────────────────────────────────────
alter table public.grading_schemes enable row level security;

create policy "grading_schemes: authenticated users can read published"
  on public.grading_schemes for select
  to authenticated
  using (status = 'published');

create policy "grading_schemes: admins can manage all"
  on public.grading_schemes for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ──────────────────────────────────────────────────────────────────────────────
alter table public.grade_points enable row level security;

create policy "grade_points: authenticated users can read published scheme bands"
  on public.grade_points for select
  to authenticated
  using (
    exists (
      select 1 from public.grading_schemes gs
      where gs.id = grading_scheme_id
        and gs.status = 'published'
    )
  );

create policy "grade_points: admins can manage all"
  on public.grade_points for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ──────────────────────────────────────────────────────────────────────────────
alter table public.academic_rule_sets enable row level security;

create policy "academic_rule_sets: authenticated users can read published"
  on public.academic_rule_sets for select
  to authenticated
  using (status = 'published');

create policy "academic_rule_sets: admins can manage all"
  on public.academic_rule_sets for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- =============================================================================
-- STUDENT DATA TABLES
-- =============================================================================

-- ── profiles ─────────────────────────────────────────────────────────────────
alter table public.profiles enable row level security;

create policy "profiles: students can read their own profile"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

create policy "profiles: students can update their own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "profiles: admins can read all profiles"
  on public.profiles for select
  to authenticated
  using (public.is_admin());

-- ── student_academic_profiles ────────────────────────────────────────────────
alter table public.student_academic_profiles enable row level security;

create policy "student_academic_profiles: students own their rows"
  on public.student_academic_profiles for all
  to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

-- ── semester_results ─────────────────────────────────────────────────────────
alter table public.semester_results enable row level security;

create policy "semester_results: students own their rows"
  on public.semester_results for all
  to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

-- ── course_results ───────────────────────────────────────────────────────────
alter table public.course_results enable row level security;

create policy "course_results: students own their rows"
  on public.course_results for all
  to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

-- ── current_marks ────────────────────────────────────────────────────────────
alter table public.current_marks enable row level security;

create policy "current_marks: students own their rows"
  on public.current_marks for all
  to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

-- ── scenarios ────────────────────────────────────────────────────────────────
alter table public.scenarios enable row level security;

create policy "scenarios: students own their rows"
  on public.scenarios for all
  to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

-- =============================================================================
-- uploads — server-only INSERT; student SELECT and restricted UPDATE
-- =============================================================================
alter table public.uploads enable row level security;

-- Students can read their own uploads (to poll status, view results, etc.)
create policy "uploads: students can read their own rows"
  on public.uploads for select
  to authenticated
  using (profile_id = auth.uid());

-- NO INSERT policy for the authenticated role.
-- Upload rows are created exclusively by a trusted Next.js Server Action
-- that runs with the Supabase service role. The server action:
--   1. Receives the file from the browser via a signed upload URL.
--   2. Validates the file type, size, and storage path server-side.
--   3. Inserts the uploads row with the correct profile_id and storage_path.
-- Because INSERT is not permitted for the authenticated role, a student
-- cannot supply a crafted storage_path or set server-managed columns.

-- Students may update two metadata fields: original_name and semester_number.
-- They may also cancel a pending upload by setting status = 'archived'.
-- All server-managed columns are protected by the BEFORE UPDATE trigger below.
create policy "uploads: students can update metadata of their own rows"
  on public.uploads for update
  to authenticated
  using (profile_id = auth.uid())
  with check (
    profile_id = auth.uid()
    -- Only these status values are reachable by a student update.
    -- The trigger enforces the transition rule (pending → archived only).
    -- Server-managed statuses (processing, needs_review, verified, failed)
    -- can only be written by the service-role backend.
    and status in ('pending', 'archived')
  );

-- ---------------------------------------------------------------------------
-- Trigger: enforce immutability of server-managed upload columns
--
-- Why a trigger is necessary:
--   RLS WITH CHECK cannot reference the OLD row values — it only sees the
--   proposed NEW row. Without a trigger, a student could supply an unchanged
--   storage_path in their UPDATE payload and the RLS policy would pass,
--   because the new row looks fine in isolation. The trigger compares OLD
--   vs NEW and blocks any attempt to change protected columns.
--
-- Role guard — dual check (current_user AND auth.jwt()):
--
--   1. current_user check:
--      On Supabase, the service role connects as the 'postgres' superuser.
--      Authenticated browser requests execute as the 'authenticated' role.
--      If current_user <> 'authenticated', we skip all column checks.
--
--   2. auth.jwt() IS NULL check:
--      auth.jwt() returns NULL when there is no JWT present — this covers
--      service-role calls, internal function calls, migration contexts, and
--      any trusted backend path that does not carry a user JWT.
--      If auth.jwt() IS NULL, we skip all column checks.
--
--   Both guards are checked with OR: either condition being true is enough
--   to allow an unrestricted update. A student browser session satisfies
--   neither (current_user = 'authenticated' AND auth.jwt() IS NOT NULL),
--   so both column checks apply.
--
--   This design is robust across Supabase version changes: even if a future
--   version changes the role name for service-role sessions, the JWT check
--   still prevents browser clients from bypassing column restrictions.
-- ---------------------------------------------------------------------------
create or replace function public.uploads_protect_server_columns()
  returns trigger
  language plpgsql
  security definer
  set search_path = public
as $$
begin
  -- ── Dual role guard ───────────────────────────────────────────────────────
  -- Allow unrestricted updates from trusted backend sessions.
  -- Condition 1: not running as the authenticated (browser) role.
  -- Condition 2: no JWT present (service-role, internal, or migration call).
  if current_user <> 'authenticated' or auth.jwt() is null then
    return new;
  end if;

  -- ── Column immutability checks (authenticated browser sessions only) ──────

  -- storage_path: set once at insert by the server action; never changeable.
  if new.storage_path is distinct from old.storage_path then
    raise exception
      'uploads: storage_path is immutable after insert (old: %, attempted: %)',
      old.storage_path, new.storage_path;
  end if;

  -- mime_type: recorded at insert from the uploaded file; immutable.
  if new.mime_type is distinct from old.mime_type then
    raise exception
      'uploads: mime_type is immutable after insert (old: %, attempted: %)',
      old.mime_type, new.mime_type;
  end if;

  -- file_size_bytes: recorded at insert; immutable.
  if new.file_size_bytes is distinct from old.file_size_bytes then
    raise exception
      'uploads: file_size_bytes is immutable after insert (old: %, attempted: %)',
      old.file_size_bytes, new.file_size_bytes;
  end if;

  -- ocr_output: written exclusively by the OCR backend via service role.
  if new.ocr_output is distinct from old.ocr_output then
    raise exception
      'uploads: ocr_output may only be set by the server backend';
  end if;

  -- error_message: written exclusively by the backend via service role.
  if new.error_message is distinct from old.error_message then
    raise exception
      'uploads: error_message may only be set by the server backend';
  end if;

  -- status: students may only transition pending → archived (cancel).
  -- All other transitions are made by the backend (service role, skips guard).
  if new.status is distinct from old.status then
    if old.status <> 'pending' or new.status <> 'archived' then
      raise exception
        'uploads: students may only change status from ''pending'' to ''archived''. '
        'Attempted: % → %', old.status, new.status;
    end if;
  end if;

  return new;
end;
$$;

comment on function public.uploads_protect_server_columns() is
  'BEFORE UPDATE trigger on uploads. Enforces column immutability for
   authenticated browser sessions. Skips all checks when:
     • current_user <> ''authenticated'' (service role runs as postgres), OR
     • auth.jwt() IS NULL (no JWT present — internal/backend call).
   Either condition is sufficient to bypass checks. Both must be absent for
   restrictions to apply, ensuring the OCR backend is never blocked.';

create trigger trg_uploads_protect_server_columns
  before update on public.uploads
  for each row execute function public.uploads_protect_server_columns();

-- ── activity_log ─────────────────────────────────────────────────────────────
alter table public.activity_log enable row level security;

create policy "activity_log: students can read their own log"
  on public.activity_log for select
  to authenticated
  using (profile_id = auth.uid());

create policy "activity_log: students can insert their own entries"
  on public.activity_log for insert
  to authenticated
  with check (profile_id = auth.uid());

-- No UPDATE or DELETE policies — this table is append-only for students.
-- Server-side processing uses the service role which bypasses RLS.
