-- =============================================================================
-- Migration 005 · Indexes
-- =============================================================================
-- Primary keys already create B-tree indexes. These additional indexes cover
-- the most common query patterns identified from the application design.
-- =============================================================================

-- ── Academic reference ────────────────────────────────────────────────────────

-- Look up regulations by university quickly
create index idx_regulations_university
  on public.regulations (university_id);

-- Look up published regulations
create index idx_regulations_status
  on public.regulations (status)
  where status = 'published';

-- Curriculum versions by regulation
create index idx_curriculum_versions_regulation
  on public.curriculum_versions (regulation_id);

-- Curriculum versions by programme + department + batch
create index idx_curriculum_versions_programme_dept_batch
  on public.curriculum_versions (programme_id, department_id, batch_year);

-- Courses by category for filtering
create index idx_courses_category
  on public.courses (category);

-- Course lookup by code
create index idx_courses_code
  on public.courses (code);

-- Curriculum courses by semester (loading a full semester's subjects)
create index idx_curriculum_courses_semester
  on public.curriculum_courses (curriculum_version_id, semester_id);

-- Assessment components by scheme (loading all components for a scheme)
create index idx_assessment_components_scheme
  on public.assessment_components (assessment_scheme_id);

-- Grade points by grading scheme
create index idx_grade_points_scheme
  on public.grade_points (grading_scheme_id);

-- ── Student data ─────────────────────────────────────────────────────────────

-- Primary student lookup: all semester results for a profile
create index idx_semester_results_profile
  on public.semester_results (profile_id);

-- Semester results filtered by type (verified vs projected)
create index idx_semester_results_profile_type
  on public.semester_results (profile_id, result_type);

-- Course results for a semester
create index idx_course_results_semester_result
  on public.course_results (semester_result_id);

-- Course results by profile (cross-semester queries)
create index idx_course_results_profile
  on public.course_results (profile_id);

-- Current marks for a course result
create index idx_current_marks_course_result
  on public.current_marks (course_result_id);

-- Current marks by profile (dashboard aggregate queries)
create index idx_current_marks_profile
  on public.current_marks (profile_id);

-- Scenarios by profile
create index idx_scenarios_profile
  on public.scenarios (profile_id);

-- Uploads by profile
create index idx_uploads_profile
  on public.uploads (profile_id);

-- Uploads by processing status (background job queries)
create index idx_uploads_status
  on public.uploads (status)
  where status in ('pending', 'processing');

-- Activity log by profile, ordered by most recent
create index idx_activity_log_profile_created
  on public.activity_log (profile_id, created_at desc);

-- Student academic profiles by profile
create index idx_student_academic_profiles_profile
  on public.student_academic_profiles (profile_id);
