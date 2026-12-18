-- =============================================================================
-- Migration · Academic Profile Extensions (Target CGPA & Custom Setup Fields)
-- =============================================================================
-- Safe, additive columns on public.student_academic_profiles so students can
-- save their university, college, programme, department, regulation, total
-- credits, and target CGPA even when reference tables are not yet seeded.
-- =============================================================================

alter table public.student_academic_profiles
  add column if not exists university_name  text,
  add column if not exists college_name     text,
  add column if not exists programme_name   text,
  add column if not exists department_name  text,
  add column if not exists regulation_name  text,
  add column if not exists total_credits    numeric(5,2) check (total_credits is null or total_credits > 0),
  add column if not exists target_cgpa      numeric(4,2) check (target_cgpa is null or (target_cgpa >= 0 and target_cgpa <= 10));
