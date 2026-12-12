-- =============================================================================
-- Migration 007 · Profile creation trigger + safe seed data  (corrected)
-- =============================================================================
-- Changes from original 20250001000006:
--
--   [FIX-8] Added DROP TRIGGER IF EXISTS before CREATE TRIGGER so this
--           migration is safe to replay (idempotent).
--
-- Seed data remains: semester ordinals 1–8 and KTU university stub only.
-- No grading rules, grade boundaries, regulations, or assessment schemes.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Trigger function: auto-create a profiles row on new auth.users insert
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
  returns trigger
  language plpgsql
  security definer
  set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'display_name',
      new.raw_user_meta_data ->> 'full_name',
      new.email
    )
  )
  on conflict (id) do nothing;   -- idempotent: safe to replay
  return new;
end;
$$;

comment on function public.handle_new_user() is
  'Creates a public.profiles row for every new auth.users entry.
   security definer bypasses RLS so the INSERT always succeeds regardless
   of RLS policies on the profiles table.
   ON CONFLICT DO NOTHING makes it safe to replay.';

-- [FIX-8] Drop before recreate so this migration is idempotent
drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Seed: semester ordinals 1–8
-- ---------------------------------------------------------------------------
insert into public.semesters (number, label) values
  (1, 'Semester 1'),
  (2, 'Semester 2'),
  (3, 'Semester 3'),
  (4, 'Semester 4'),
  (5, 'Semester 5'),
  (6, 'Semester 6'),
  (7, 'Semester 7'),
  (8, 'Semester 8')
on conflict (number) do nothing;

-- ---------------------------------------------------------------------------
-- Seed: KTU university stub (name only — no academic rules)
-- ---------------------------------------------------------------------------
insert into public.universities (name, short_name, country, website_url)
values (
  'APJ Abdul Kalam Technological University',
  'KTU',
  'India',
  'https://ktu.edu.in'
)
on conflict (short_name) do nothing;

-- ---------------------------------------------------------------------------
-- NOT seeded (requires official verification before insertion):
--   programmes, departments, regulations, curriculum_versions,
--   courses, assessment_schemes, grading_schemes, grade_points,
--   academic_rule_sets
-- See: implementation-plan/04-KTU-ACADEMIC-RULES.md
-- ---------------------------------------------------------------------------
