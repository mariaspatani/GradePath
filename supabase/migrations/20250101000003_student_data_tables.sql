-- =============================================================================
-- Migration 004 · Student data tables  (corrected)
-- =============================================================================
-- Changes from original 20250001000003:
--
--   [FIX-1] course_results: dropped the useless CHECK constraint
--           course_results_profile_matches (it only checked NOT NULL, which the
--           column declaration already guarantees). Replaced with trigger
--           trg_course_results_check_profile_ownership that verifies
--           course_results.profile_id matches semester_results.profile_id.
--
--   [FIX-2] current_marks: added trigger
--           trg_current_marks_check_profile_ownership that verifies
--           current_marks.profile_id matches course_results.profile_id,
--           preventing a student from attaching marks to another student's
--           course result.
--
--   [FIX-4] semester_results: replaced the broad UNIQUE
--           (profile_id, semester_number, result_type) constraint with:
--             • a PARTIAL UNIQUE index covering only result_type = 'verified'
--               — still prevents duplicate official results per semester.
--             • No uniqueness restriction on 'projected' or 'draft' rows,
--               allowing multiple named scenarios without constraint violations.
--             • Added exam_session to the verified partial index so that a
--               legitimate revised result for the same semester (different
--               exam_session, e.g. supplementary) is allowed.
--
--   [FIX-5] student_academic_profiles: added partial unique index enforcing
--           at most one is_active = true row per profile_id.
--
--   [FIX-6] course_results uniqueness: replaced the single table-level UNIQUE
--           constraint (semester_result_id, course_code, attempt_number) —
--           which silently allowed duplicate rows when course_code IS NULL
--           because PostgreSQL treats each NULL as distinct — with two partial
--           unique indexes covering all identifier combinations:
--             • When course_code IS NOT NULL: unique on
--               (semester_result_id, course_code, attempt_number).
--             • When course_code IS NULL and curriculum_course_id IS NOT NULL:
--               unique on (semester_result_id, curriculum_course_id, attempt_number).
--             • A CHECK constraint prevents both identifiers being NULL at once.
--
-- All other table definitions are identical to the original migration.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key,     -- same as auth.users.id (set by trigger)
  display_name  text,
  avatar_url    text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

comment on table public.profiles is
  'Student profile. id = auth.users.id. Created automatically on signup by trigger.';

-- ---------------------------------------------------------------------------
-- student_academic_profiles
-- ---------------------------------------------------------------------------
create table public.student_academic_profiles (
  id                    uuid primary key default gen_random_uuid(),
  profile_id            uuid not null references public.profiles (id) on delete cascade,
  curriculum_version_id uuid references public.curriculum_versions (id) on delete restrict,
  admission_year        smallint not null check (admission_year between 1990 and 2100),
  current_semester      smallint not null check (current_semester between 1 and 20),
  is_active             boolean not null default true,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create trigger student_academic_profiles_updated_at
  before update on public.student_academic_profiles
  for each row execute function public.set_updated_at();

-- [FIX-5] Enforce at most one active academic profile per student.
-- A partial unique index is the correct tool: it only indexes rows where
-- is_active IS TRUE, so deactivated profiles don't block future ones.
create unique index student_academic_profiles_one_active_per_profile
  on public.student_academic_profiles (profile_id)
  where is_active = true;

comment on table public.student_academic_profiles is
  'Links a student to a curriculum version (programme × department × regulation × batch).
   At most one row per student may have is_active = true (enforced by partial unique index).';

-- ---------------------------------------------------------------------------
-- semester_results
-- ---------------------------------------------------------------------------
create table public.semester_results (
  id                           uuid primary key default gen_random_uuid(),
  profile_id                   uuid not null references public.profiles (id) on delete cascade,
  student_academic_profile_id  uuid references public.student_academic_profiles (id) on delete set null,
  semester_id                  uuid references public.semesters (id) on delete restrict,
  semester_number              smallint not null check (semester_number between 1 and 20),
  sgpa_direct                  numeric(4,3) check (sgpa_direct between 0 and 10),
  total_credits_direct         numeric(5,2) check (total_credits_direct >= 0),
  entry_source                 text not null default 'manual'
                                 check (entry_source in ('manual', 'ocr', 'import')),
  result_type                  text not null default 'verified'
                                 check (result_type in ('verified', 'projected', 'draft')),
  exam_session                 text,     -- e.g. "November 2023"
  academic_year                text,     -- e.g. "2023-24"
  notes                        text,
  created_at                   timestamptz not null default now(),
  updated_at                   timestamptz not null default now()

  -- [FIX-4] Original broad unique constraint removed.
  -- See partial unique indexes below.
);

create trigger semester_results_updated_at
  before update on public.semester_results
  for each row execute function public.set_updated_at();

-- [FIX-4a] Uniqueness for VERIFIED semester results.
--
-- Index expression: COALESCE(exam_session, '')
--   • A NULL exam_session and an empty-string exam_session both map to ''.
--     This means two verified rows for the same semester where both have no
--     session label (NULL or '') will correctly conflict.
--   • Two verified rows with DIFFERENT non-null session labels
--     (e.g. 'November 2023' vs 'May 2024') coexist — this represents a
--     supplementary/re-sit result for the same semester.
--   • An empty string '' is treated identically to NULL. If your application
--     ever stores '' as a session label, normalise it to NULL before insert.
create unique index semester_results_one_verified_per_session
  on public.semester_results (profile_id, semester_number, coalesce(exam_session, ''))
  where result_type = 'verified';

-- [FIX-4b] For projected/draft rows there is intentionally NO uniqueness
-- constraint — the scenarios table manages named scenarios, and multiple
-- draft rows may exist during data entry.

comment on table public.semester_results is
  'Top-level semester record. result_type separates verified results from
   projections and drafts. Uniqueness for verified rows is enforced per
   (profile, semester_number, exam_session) via a partial unique index.';

-- ---------------------------------------------------------------------------
-- course_results
-- ---------------------------------------------------------------------------
create table public.course_results (
  id                    uuid primary key default gen_random_uuid(),
  semester_result_id    uuid not null
                           references public.semester_results (id) on delete cascade,
  profile_id            uuid not null references public.profiles (id) on delete cascade,
  curriculum_course_id  uuid references public.curriculum_courses (id) on delete restrict,
  course_code           text,
  course_title          text,
  credits               numeric(4,2) check (credits >= 0),
  grade                 text,
  grade_point           numeric(4,2) check (grade_point >= 0 and grade_point <= 10),
  total_marks           numeric(6,2) check (total_marks >= 0),
  result_status         text not null default 'pass'
                           check (result_status in
                             ('pass', 'fail', 'absent', 'withheld',
                              'incomplete', 'exempted', 'not_applicable')),
  entry_source          text not null default 'manual'
                           check (entry_source in ('manual', 'ocr', 'import')),
  result_type           text not null default 'verified'
                           check (result_type in ('verified', 'projected', 'draft')),
  attempt_number        smallint not null default 1 check (attempt_number >= 1),
  is_current_attempt    boolean not null default true,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),

  -- [FIX-6] At least one course identifier must be present.
  -- course_code covers manually-entered and OCR-imported results.
  -- curriculum_course_id covers results matched to the loaded curriculum.
  -- Having both NULL produces an unidentifiable row.
  constraint course_results_requires_identifier
    check (course_code is not null or curriculum_course_id is not null)

  -- [FIX-1] The original constraint course_results_profile_matches only
  -- checked (profile_id IS NOT NULL) which is redundant. It has been removed.
  -- Cross-row ownership enforcement is now done by trigger below.
  --
  -- [FIX-6] The original table-level UNIQUE (semester_result_id, course_code,
  -- attempt_number) has been removed here because PostgreSQL treats each NULL
  -- as distinct from every other NULL in a unique constraint — meaning two rows
  -- with course_code = NULL would never conflict, allowing silent duplicates.
  -- Replaced below by two partial unique indexes that cover all cases safely.
);

create trigger course_results_updated_at
  before update on public.course_results
  for each row execute function public.set_updated_at();

-- [FIX-6a] Uniqueness when course_code is present.
-- Uses (semester_result_id, course_code, attempt_number).
-- This index only indexes rows where course_code IS NOT NULL, so NULL values
-- are excluded entirely — no NULL-equality ambiguity.
create unique index course_results_unique_by_code
  on public.course_results (semester_result_id, course_code, attempt_number)
  where course_code is not null;

-- [FIX-6b] Uniqueness when course_code is absent but curriculum_course_id is present.
-- Covers results that are matched to the curriculum but have no course code stored.
-- Only indexes rows where course_code IS NULL AND curriculum_course_id IS NOT NULL.
create unique index course_results_unique_by_curriculum_course
  on public.course_results (semester_result_id, curriculum_course_id, attempt_number)
  where course_code is null and curriculum_course_id is not null;

-- Note: The CHECK constraint above prevents both being NULL simultaneously,
-- so the two partial indexes together cover every valid row exactly once.

-- [FIX-1] Trigger: verify course_results.profile_id matches the owner of the
-- referenced semester_result row.  Prevents a student from inserting a
-- course_result under their profile_id but pointing to another student's
-- semester_result_id.
create or replace function public.check_course_result_profile_ownership()
  returns trigger
  language plpgsql
  security definer
  set search_path = public
as $$
declare
  v_owner uuid;
begin
  select profile_id
    into v_owner
    from public.semester_results
   where id = new.semester_result_id;

  if v_owner is null then
    raise exception
      'course_results: referenced semester_result % does not exist',
      new.semester_result_id;
  end if;

  if v_owner <> new.profile_id then
    raise exception
      'course_results: profile_id % does not match the owner of semester_result % (owner: %)',
      new.profile_id, new.semester_result_id, v_owner;
  end if;

  return new;
end;
$$;

comment on function public.check_course_result_profile_ownership() is
  'Ensures course_results.profile_id matches the owner of the referenced
   semester_result row. Fires on INSERT and UPDATE.';

create trigger trg_course_results_check_profile_ownership
  before insert or update on public.course_results
  for each row execute function public.check_course_result_profile_ownership();

-- ---------------------------------------------------------------------------
-- current_marks
-- ---------------------------------------------------------------------------
create table public.current_marks (
  id                      uuid primary key default gen_random_uuid(),
  profile_id              uuid not null references public.profiles (id) on delete cascade,
  course_result_id        uuid not null
                             references public.course_results (id) on delete cascade,
  assessment_component_id uuid references public.assessment_components (id) on delete restrict,
  component_code          text,
  entry_type              text not null default 'actual'
                             check (entry_type in ('actual', 'expected')),
  marks_obtained          numeric(6,2) not null check (marks_obtained >= 0),
  maximum_marks           numeric(6,2) not null check (maximum_marks > 0),
  constraint current_marks_obtained_lte_maximum
    check (marks_obtained <= maximum_marks),
  notes                   text,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),

  constraint current_marks_result_component_type_unique
    unique (course_result_id, component_code, entry_type)
);

create trigger current_marks_updated_at
  before update on public.current_marks
  for each row execute function public.set_updated_at();

-- [FIX-2] Trigger: verify current_marks.profile_id matches the owner of the
-- referenced course_result row.  Without this, student A could insert marks
-- with profile_id = A but course_result_id pointing to student B's record,
-- bypassing RLS on current_marks.
create or replace function public.check_current_marks_profile_ownership()
  returns trigger
  language plpgsql
  security definer
  set search_path = public
as $$
declare
  v_owner uuid;
begin
  select profile_id
    into v_owner
    from public.course_results
   where id = new.course_result_id;

  if v_owner is null then
    raise exception
      'current_marks: referenced course_result % does not exist',
      new.course_result_id;
  end if;

  if v_owner <> new.profile_id then
    raise exception
      'current_marks: profile_id % does not match the owner of course_result % (owner: %)',
      new.profile_id, new.course_result_id, v_owner;
  end if;

  return new;
end;
$$;

comment on function public.check_current_marks_profile_ownership() is
  'Ensures current_marks.profile_id matches the owner of the referenced
   course_result row. Fires on INSERT and UPDATE.';

create trigger trg_current_marks_check_profile_ownership
  before insert or update on public.current_marks
  for each row execute function public.check_current_marks_profile_ownership();

-- ---------------------------------------------------------------------------
-- scenarios
-- ---------------------------------------------------------------------------
create table public.scenarios (
  id                  uuid primary key default gen_random_uuid(),
  profile_id          uuid not null references public.profiles (id) on delete cascade,
  semester_result_id  uuid references public.semester_results (id) on delete set null,
  name                text not null,
  color               text,
  input_snapshot      jsonb not null default '{}',
  output_snapshot     jsonb not null default '{}',
  engine_version      text,
  is_active           boolean not null default true,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create trigger scenarios_updated_at
  before update on public.scenarios
  for each row execute function public.set_updated_at();

comment on table public.scenarios is
  'User-saved prediction scenarios. Snapshots allow reproducing earlier calculations.';

-- ---------------------------------------------------------------------------
-- uploads
-- ---------------------------------------------------------------------------
-- [FIX-3] Column restrictions are enforced by the RLS UPDATE policy in
-- migration 005 (see uploads_student_update_allowed_columns policy).
-- The table definition is unchanged from the original.
-- ---------------------------------------------------------------------------
create table public.uploads (
  id              uuid primary key default gen_random_uuid(),
  profile_id      uuid not null references public.profiles (id) on delete cascade,
  storage_path    text not null,
  original_name   text,
  mime_type       text,
  file_size_bytes bigint check (file_size_bytes >= 0),
  status          text not null default 'pending'
                    check (status in
                      ('pending', 'processing', 'needs_review',
                       'verified', 'failed', 'archived')),
  semester_number smallint check (semester_number between 1 and 20),
  ocr_output      jsonb,
  error_message   text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create trigger uploads_updated_at
  before update on public.uploads
  for each row execute function public.set_updated_at();

comment on table public.uploads is
  'Tracks files uploaded for OCR processing. storage_path is a private Supabase
   Storage bucket path. Students may only update: original_name, semester_number,
   and status = ''archived'' (to cancel). All other columns are server-managed.';

-- ---------------------------------------------------------------------------
-- activity_log
-- ---------------------------------------------------------------------------
create table public.activity_log (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references public.profiles (id) on delete cascade,
  action      text not null,
  entity_type text,
  entity_id   uuid,
  metadata    jsonb not null default '{}',
  created_at  timestamptz not null default now()
);

comment on table public.activity_log is
  'Append-only audit log. Students may read and insert; they may never update or delete rows.';
