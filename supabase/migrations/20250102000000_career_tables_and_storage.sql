-- =============================================================================
-- Migration · Career Intelligence Tables & Private Resume Storage
-- =============================================================================
-- Safe, additive migration for Career Real Mode:
--   • public.resumes
--   • public.resume_analyses
--   • public.career_history
--   • public.skills_assessments
--   • private storage bucket `resumes` + owner-scoped RLS policies
-- Does NOT drop or alter any existing Academic tables.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. resumes
-- ---------------------------------------------------------------------------
create table if not exists public.resumes (
  id              uuid primary key default gen_random_uuid(),
  profile_id      uuid not null references public.profiles (id) on delete cascade,
  file_name       text not null,
  mime_type       text,
  file_size_bytes integer,
  storage_path    text not null,
  extracted_text  text,
  page_count      integer,
  target_role     text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

drop trigger if exists resumes_updated_at on public.resumes;
create trigger resumes_updated_at
  before update on public.resumes
  for each row execute function public.set_updated_at();

create index if not exists idx_resumes_profile_created
  on public.resumes (profile_id, created_at desc);

alter table public.resumes enable row level security;

drop policy if exists "resumes: owners can select" on public.resumes;
create policy "resumes: owners can select"
  on public.resumes for select
  to authenticated
  using (profile_id = auth.uid());

drop policy if exists "resumes: owners can insert" on public.resumes;
create policy "resumes: owners can insert"
  on public.resumes for insert
  to authenticated
  with check (profile_id = auth.uid());

drop policy if exists "resumes: owners can update" on public.resumes;
create policy "resumes: owners can update"
  on public.resumes for update
  to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

drop policy if exists "resumes: owners can delete" on public.resumes;
create policy "resumes: owners can delete"
  on public.resumes for delete
  to authenticated
  using (profile_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 2. resume_analyses
-- ---------------------------------------------------------------------------
create table if not exists public.resume_analyses (
  id          uuid primary key default gen_random_uuid(),
  resume_id   uuid references public.resumes (id) on delete set null,
  profile_id  uuid not null references public.profiles (id) on delete cascade,
  resume_name text not null,
  score       integer not null check (score between 0 and 100),
  grade       text not null,
  provider    text not null,
  model       text,
  target_role text,
  analysis    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists idx_resume_analyses_profile_created
  on public.resume_analyses (profile_id, created_at desc);

alter table public.resume_analyses enable row level security;

drop policy if exists "resume_analyses: owners can select" on public.resume_analyses;
create policy "resume_analyses: owners can select"
  on public.resume_analyses for select
  to authenticated
  using (profile_id = auth.uid());

drop policy if exists "resume_analyses: owners can insert" on public.resume_analyses;
create policy "resume_analyses: owners can insert"
  on public.resume_analyses for insert
  to authenticated
  with check (profile_id = auth.uid());

drop policy if exists "resume_analyses: owners can delete" on public.resume_analyses;
create policy "resume_analyses: owners can delete"
  on public.resume_analyses for delete
  to authenticated
  using (profile_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 3. career_history
-- ---------------------------------------------------------------------------
create table if not exists public.career_history (
  id           uuid primary key default gen_random_uuid(),
  profile_id   uuid not null references public.profiles (id) on delete cascade,
  resume_id    uuid references public.resumes (id) on delete set null,
  analysis_id  uuid references public.resume_analyses (id) on delete set null,
  resume_name  text not null,
  score        integer not null check (score between 0 and 100),
  skills_found integer not null default 0,
  top_skill    text not null default '—',
  provider     text not null default 'gemini',
  created_at   timestamptz not null default now()
);

create index if not exists idx_career_history_profile_created
  on public.career_history (profile_id, created_at desc);

alter table public.career_history enable row level security;

drop policy if exists "career_history: owners can select" on public.career_history;
create policy "career_history: owners can select"
  on public.career_history for select
  to authenticated
  using (profile_id = auth.uid());

drop policy if exists "career_history: owners can insert" on public.career_history;
create policy "career_history: owners can insert"
  on public.career_history for insert
  to authenticated
  with check (profile_id = auth.uid());

drop policy if exists "career_history: owners can delete" on public.career_history;
create policy "career_history: owners can delete"
  on public.career_history for delete
  to authenticated
  using (profile_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 4. skills_assessments
-- ---------------------------------------------------------------------------
create table if not exists public.skills_assessments (
  id                   uuid primary key default gen_random_uuid(),
  profile_id           uuid not null references public.profiles (id) on delete cascade,
  analysis_id          uuid references public.resume_analyses (id) on delete set null,
  target_role          text,
  technical_skills     jsonb not null default '[]'::jsonb,
  soft_skills          jsonb not null default '[]'::jsonb,
  tool_skills          jsonb not null default '[]'::jsonb,
  skill_gaps           jsonb not null default '[]'::jsonb,
  recommended_skills   jsonb not null default '[]'::jsonb,
  self_assessed_skills jsonb not null default '[]'::jsonb,
  readiness_score      integer check (readiness_score between 0 and 100),
  notes                text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

drop trigger if exists skills_assessments_updated_at on public.skills_assessments;
create trigger skills_assessments_updated_at
  before update on public.skills_assessments
  for each row execute function public.set_updated_at();

create index if not exists idx_skills_assessments_profile_created
  on public.skills_assessments (profile_id, created_at desc);

alter table public.skills_assessments enable row level security;

drop policy if exists "skills_assessments: owners can select" on public.skills_assessments;
create policy "skills_assessments: owners can select"
  on public.skills_assessments for select
  to authenticated
  using (profile_id = auth.uid());

drop policy if exists "skills_assessments: owners can insert" on public.skills_assessments;
create policy "skills_assessments: owners can insert"
  on public.skills_assessments for insert
  to authenticated
  with check (profile_id = auth.uid());

drop policy if exists "skills_assessments: owners can update" on public.skills_assessments;
create policy "skills_assessments: owners can update"
  on public.skills_assessments for update
  to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

drop policy if exists "skills_assessments: owners can delete" on public.skills_assessments;
create policy "skills_assessments: owners can delete"
  on public.skills_assessments for delete
  to authenticated
  using (profile_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 5. Private Storage Bucket: `resumes`
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', false)
on conflict (id) do nothing;

drop policy if exists "resumes bucket: owners can select" on storage.objects;
create policy "resumes bucket: owners can select"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "resumes bucket: owners can insert" on storage.objects;
create policy "resumes bucket: owners can insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "resumes bucket: owners can delete" on storage.objects;
create policy "resumes bucket: owners can delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
