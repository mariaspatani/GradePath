-- =============================================================================
-- Migration 002 · Academic reference tables
-- =============================================================================
-- These tables hold university-level configuration that students READ but only
-- authorized administrators may WRITE. No KTU grading rules are hard-coded
-- here; regulations are created as admin-managed records.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- universities
-- ---------------------------------------------------------------------------
create table public.universities (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  short_name   text not null,         -- e.g. "KTU"
  country      text not null default 'India',
  website_url  text,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  constraint universities_short_name_unique unique (short_name)
);

create trigger universities_updated_at
  before update on public.universities
  for each row execute function public.set_updated_at();

comment on table public.universities is
  'Master list of universities supported by GradePath.';

-- ---------------------------------------------------------------------------
-- programmes
-- ---------------------------------------------------------------------------
create table public.programmes (
  id             uuid primary key default gen_random_uuid(),
  university_id  uuid not null references public.universities (id) on delete restrict,
  name           text not null,       -- e.g. "Bachelor of Technology"
  short_name     text not null,       -- e.g. "B.Tech"
  level          text not null,       -- 'undergraduate' | 'postgraduate' | 'doctoral'
  duration_years smallint not null check (duration_years > 0),
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),

  constraint programmes_university_short_name_unique
    unique (university_id, short_name)
);

create trigger programmes_updated_at
  before update on public.programmes
  for each row execute function public.set_updated_at();

comment on table public.programmes is
  'Academic programmes offered at each university.';

-- ---------------------------------------------------------------------------
-- departments
-- ---------------------------------------------------------------------------
create table public.departments (
  id             uuid primary key default gen_random_uuid(),
  university_id  uuid not null references public.universities (id) on delete restrict,
  name           text not null,       -- e.g. "Computer Science & Engineering"
  code           text not null,       -- e.g. "CSE"
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),

  constraint departments_university_code_unique
    unique (university_id, code)
);

create trigger departments_updated_at
  before update on public.departments
  for each row execute function public.set_updated_at();

comment on table public.departments is
  'Engineering departments within a university.';

-- ---------------------------------------------------------------------------
-- regulations
-- ---------------------------------------------------------------------------
-- A regulation defines an academic ruleset: credit scheme, grading, pass
-- criteria, etc. It is NOT populated with actual values here — only the
-- record stub is created. Values must be added after official verification.
-- ---------------------------------------------------------------------------
create table public.regulations (
  id               uuid primary key default gen_random_uuid(),
  university_id    uuid not null references public.universities (id) on delete restrict,
  code             text not null,     -- e.g. "KTU-2019"
  title            text not null,     -- e.g. "KTU B.Tech 2019 Scheme"
  effective_from   date,              -- batch/admission year from which this applies
  effective_until  date,              -- null means still current
  status           text not null default 'draft'
                     check (status in ('draft', 'published', 'archived')),
  source_document  text,              -- URL or reference to the official document
  verified_by      text,              -- name/role of the person who verified
  verified_at      timestamptz,
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),

  constraint regulations_university_code_unique
    unique (university_id, code)
);

create trigger regulations_updated_at
  before update on public.regulations
  for each row execute function public.set_updated_at();

comment on table public.regulations is
  'Academic regulations. Only "published" regulations may be used in student profiles.
   Never publish a regulation without official verification (see 04-KTU-ACADEMIC-RULES.md).';

-- ---------------------------------------------------------------------------
-- curriculum_versions
-- ---------------------------------------------------------------------------
-- Links a regulation to a specific programme × department × batch.
-- Multiple curriculum versions may exist under one regulation.
-- ---------------------------------------------------------------------------
create table public.curriculum_versions (
  id              uuid primary key default gen_random_uuid(),
  regulation_id   uuid not null references public.regulations (id) on delete restrict,
  programme_id    uuid not null references public.programmes (id) on delete restrict,
  department_id   uuid not null references public.departments (id) on delete restrict,
  batch_year      smallint not null,  -- admission year this curriculum applies to
  version         smallint not null default 1,
  status          text not null default 'draft'
                    check (status in ('draft', 'published', 'archived')),
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  constraint curriculum_versions_unique
    unique (regulation_id, programme_id, department_id, batch_year, version)
);

create trigger curriculum_versions_updated_at
  before update on public.curriculum_versions
  for each row execute function public.set_updated_at();

comment on table public.curriculum_versions is
  'A versioned curriculum tying regulation + programme + department + admission batch.';

-- ---------------------------------------------------------------------------
-- semesters
-- ---------------------------------------------------------------------------
-- A semester is a reusable ordinal (1, 2, 3 …). Linked to curriculum
-- courses via curriculum_courses.
-- ---------------------------------------------------------------------------
create table public.semesters (
  id          uuid primary key default gen_random_uuid(),
  number      smallint not null check (number between 1 and 20),
  label       text not null,          -- e.g. "Semester 1", "S1"
  created_at  timestamptz not null default now(),

  constraint semesters_number_unique unique (number)
);

comment on table public.semesters is
  'Reusable semester ordinals shared across all regulations.';

-- ---------------------------------------------------------------------------
-- courses
-- ---------------------------------------------------------------------------
-- A course is a reusable catalogue entry. The same course code may appear in
-- multiple curriculum versions. Credits and category are set per
-- curriculum_course (not here) because they can differ across regulations.
-- ---------------------------------------------------------------------------
create table public.courses (
  id          uuid primary key default gen_random_uuid(),
  code        text not null,
  title       text not null,
  -- Category captures the structural type for display / filtering purposes.
  -- The assessment scheme controls how marks are calculated.
  category    text not null
                check (category in
                  ('theory', 'lab', 'integrated', 'project',
                   'seminar', 'audit', 'elective', 'other')),
  description text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint courses_code_unique unique (code)
);

create trigger courses_updated_at
  before update on public.courses
  for each row execute function public.set_updated_at();

comment on table public.courses is
  'Course catalogue. Credits and assessment details live in curriculum_courses.';

-- ---------------------------------------------------------------------------
-- curriculum_courses
-- ---------------------------------------------------------------------------
-- Joins a course into a specific curriculum version and semester,
-- and attaches credits and an assessment scheme.
-- ---------------------------------------------------------------------------
create table public.curriculum_courses (
  id                   uuid primary key default gen_random_uuid(),
  curriculum_version_id uuid not null
                          references public.curriculum_versions (id) on delete restrict,
  semester_id          uuid not null
                          references public.semesters (id) on delete restrict,
  course_id            uuid not null
                          references public.courses (id) on delete restrict,
  credits              numeric(4,2) not null check (credits >= 0),
  -- Override category at curriculum level when it differs from the catalogue.
  -- NULL means use courses.category.
  category_override    text
                         check (category_override in
                           ('theory', 'lab', 'integrated', 'project',
                            'seminar', 'audit', 'elective', 'other')),
  -- Refers to the assessment scheme applicable for this course in this
  -- curriculum. May be null before the scheme is configured.
  assessment_scheme_id uuid,          -- FK added after assessment_schemes exists
  is_optional          boolean not null default false,
  display_order        smallint,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),

  constraint curriculum_courses_unique
    unique (curriculum_version_id, semester_id, course_id)
);

create trigger curriculum_courses_updated_at
  before update on public.curriculum_courses
  for each row execute function public.set_updated_at();

comment on table public.curriculum_courses is
  'Maps a course into a curriculum version + semester with credits and assessment scheme.';
