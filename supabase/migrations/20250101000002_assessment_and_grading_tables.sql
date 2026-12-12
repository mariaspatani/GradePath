-- =============================================================================
-- Migration 003 · Assessment schemes, grading scales, and academic rule sets
-- =============================================================================
-- IMPORTANT: No KTU-specific grade boundaries, pass marks, or assessment
-- weights are stored here. These values must be inserted only after official
-- verification (see 04-KTU-ACADEMIC-RULES.md).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- assessment_schemes
-- ---------------------------------------------------------------------------
-- Defines the name and version of an assessment rule set.
-- Individual components are in assessment_components.
-- ---------------------------------------------------------------------------
create table public.assessment_schemes (
  id             uuid primary key default gen_random_uuid(),
  regulation_id  uuid not null references public.regulations (id) on delete restrict,
  name           text not null,       -- e.g. "KTU 2019 Theory Assessment"
  version        smallint not null default 1,
  description    text,
  status         text not null default 'draft'
                   check (status in ('draft', 'published', 'archived')),
  -- Flexible metadata: component combination rules, rounding, special flags.
  -- Stored as JSONB so the schema evolves without migrations for every rule.
  -- The calculation engine reads this alongside assessment_components.
  rules_config   jsonb not null default '{}',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),

  constraint assessment_schemes_regulation_name_version_unique
    unique (regulation_id, name, version)
);

create trigger assessment_schemes_updated_at
  before update on public.assessment_schemes
  for each row execute function public.set_updated_at();

comment on table public.assessment_schemes is
  'An assessment rule set for a regulation. rules_config holds flexible calculation metadata.';

-- ---------------------------------------------------------------------------
-- assessment_components
-- ---------------------------------------------------------------------------
-- Individual components (internal, series 1, external, viva, etc.) that make
-- up an assessment scheme. Max marks are configurable per component.
-- ---------------------------------------------------------------------------
create table public.assessment_components (
  id                   uuid primary key default gen_random_uuid(),
  assessment_scheme_id uuid not null
                          references public.assessment_schemes (id) on delete restrict,
  component_code       text not null,   -- e.g. "INTERNAL", "SERIES1", "EXTERNAL"
  label                text not null,   -- e.g. "Internal Assessment"
  maximum_marks        numeric(6,2) not null check (maximum_marks > 0),
  is_required          boolean not null default true,
  display_order        smallint not null default 0,
  -- Optional extra metadata (rounding rule, minimum passing marks, etc.)
  config               jsonb not null default '{}',
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),

  constraint assessment_components_scheme_code_unique
    unique (assessment_scheme_id, component_code)
);

create trigger assessment_components_updated_at
  before update on public.assessment_components
  for each row execute function public.set_updated_at();

comment on table public.assessment_components is
  'Individual assessment components within a scheme. Config stores per-component rules.';

-- Now that assessment_schemes exists, add the deferred FK on curriculum_courses
alter table public.curriculum_courses
  add constraint curriculum_courses_assessment_scheme_fk
    foreign key (assessment_scheme_id)
    references public.assessment_schemes (id) on delete restrict;

-- ---------------------------------------------------------------------------
-- grading_schemes
-- ---------------------------------------------------------------------------
-- A grading scheme is a named, versioned set of grade bands.
-- Multiple grade bands (grade_scale_bands) are attached to it.
-- A regulation may have different grading schemes for different course types.
-- ---------------------------------------------------------------------------
create table public.grading_schemes (
  id             uuid primary key default gen_random_uuid(),
  regulation_id  uuid not null references public.regulations (id) on delete restrict,
  name           text not null,        -- e.g. "KTU 2019 Standard Grade Scale"
  version        smallint not null default 1,
  description    text,
  status         text not null default 'draft'
                   check (status in ('draft', 'published', 'archived')),
  -- Boundary handling rule: 'inclusive_upper' | 'inclusive_lower' | 'other'
  boundary_rule  text not null default 'inclusive_upper',
  notes          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),

  constraint grading_schemes_regulation_name_version_unique
    unique (regulation_id, name, version)
);

create trigger grading_schemes_updated_at
  before update on public.grading_schemes
  for each row execute function public.set_updated_at();

comment on table public.grading_schemes is
  'Named, versioned grade scale definition. Grade bands live in grade_points.';

-- ---------------------------------------------------------------------------
-- grade_points
-- (named grade_points to match the task spec; conceptually grade scale bands)
-- ---------------------------------------------------------------------------
-- Each row maps a score range to a grade symbol and grade point.
-- Boundaries must be non-overlapping within a scheme — enforced by the
-- application and admin tooling, not by a SQL constraint (impractical for
-- open-ended ranges).
-- ---------------------------------------------------------------------------
create table public.grade_points (
  id                uuid primary key default gen_random_uuid(),
  grading_scheme_id uuid not null
                       references public.grading_schemes (id) on delete restrict,
  grade             text not null,       -- e.g. "S", "A+", "A", "B+", "B", "C", "D", "F"
  grade_point       numeric(4,2) not null check (grade_point >= 0),
  lower_bound       numeric(6,2) not null,  -- minimum score for this grade
  upper_bound       numeric(6,2) not null,  -- maximum score for this grade
  is_pass           boolean not null default true,
  display_order     smallint not null default 0,
  notes             text,
  created_at        timestamptz not null default now(),

  constraint grade_points_scheme_grade_unique
    unique (grading_scheme_id, grade),
  constraint grade_points_bounds_valid
    check (upper_bound >= lower_bound)
);

comment on table public.grade_points is
  'Score range → grade symbol → grade point mapping for a grading scheme.
   Boundaries must not overlap; enforced by admin tooling. Never copy from
   another regulation without official verification.';

-- ---------------------------------------------------------------------------
-- academic_rule_sets
-- ---------------------------------------------------------------------------
-- Stores configurable SGPA/CGPA formula parameters, exclusion rules,
-- rounding conventions and other regulation-specific calculation metadata.
-- Uses JSONB so rule evolution does not require schema changes.
-- ---------------------------------------------------------------------------
create table public.academic_rule_sets (
  id              uuid primary key default gen_random_uuid(),
  regulation_id   uuid not null references public.regulations (id) on delete restrict,
  name            text not null,
  version         smallint not null default 1,
  status          text not null default 'draft'
                    check (status in ('draft', 'published', 'archived')),
  -- The actual rules: SGPA formula, CGPA formula, audit-course exclusions,
  -- repeat-exam treatment, rounding precision, etc.
  -- Keys are defined by the calculation engine, NOT hard-coded here.
  config          jsonb not null default '{}',
  source_ref      text,               -- official document reference
  verified_by     text,
  verified_at     timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  constraint academic_rule_sets_unique
    unique (regulation_id, name, version)
);

create trigger academic_rule_sets_updated_at
  before update on public.academic_rule_sets
  for each row execute function public.set_updated_at();

comment on table public.academic_rule_sets is
  'JSONB-based calculation rule set. Config keys are interpreted by the calculation engine.
   Must be populated from verified official documents only.';
