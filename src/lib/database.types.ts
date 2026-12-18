/**
 * GradePath – Database type definitions
 *
 * These types mirror the PostgreSQL schema defined in supabase/migrations/.
 * They are hand-maintained for now. Once the Supabase CLI is set up you can
 * regenerate them with:
 *   npx supabase gen types typescript --project-id <ref> > src/lib/database.types.ts
 *
 * Do NOT import demo data from demoData.ts here — this file describes the
 * real database schema only.
 */

// ─── Enums (matches CHECK constraints in SQL) ─────────────────────────────────

export type RegulationStatus       = "draft" | "published" | "archived";
export type CurriculumStatus       = "draft" | "published" | "archived";
export type AssessmentSchemeStatus = "draft" | "published" | "archived";
export type GradingSchemeStatus    = "draft" | "published" | "archived";
export type AcademicRuleStatus     = "draft" | "published" | "archived";

export type CourseCategory =
  | "theory" | "lab" | "integrated"
  | "project" | "seminar" | "audit" | "elective" | "other";

export type EntrySource  = "manual" | "ocr" | "import";
export type ResultType   = "verified" | "projected" | "draft";
export type ResultStatus =
  | "pass" | "fail" | "absent" | "withheld"
  | "incomplete" | "exempted" | "not_applicable";

export type MarkEntryType = "actual" | "expected";

export type UploadStatus =
  | "pending" | "processing" | "needs_review"
  | "verified" | "failed" | "archived";

// ─── Academic reference tables ───────────────────────────────────────────────

export interface University {
  id:          string;
  name:        string;
  short_name:  string;
  country:     string;
  website_url: string | null;
  is_active:   boolean;
  created_at:  string;
  updated_at:  string;
}

export interface Programme {
  id:             string;
  university_id:  string;
  name:           string;
  short_name:     string;
  level:          string;
  duration_years: number;
  is_active:      boolean;
  created_at:     string;
  updated_at:     string;
}

export interface Department {
  id:            string;
  university_id: string;
  name:          string;
  code:          string;
  is_active:     boolean;
  created_at:    string;
  updated_at:    string;
}

export interface Regulation {
  id:               string;
  university_id:    string;
  code:             string;
  title:            string;
  effective_from:   string | null;   // date ISO string
  effective_until:  string | null;
  status:           RegulationStatus;
  source_document:  string | null;
  verified_by:      string | null;
  verified_at:      string | null;
  notes:            string | null;
  created_at:       string;
  updated_at:       string;
}

export interface CurriculumVersion {
  id:              string;
  regulation_id:   string;
  programme_id:    string;
  department_id:   string;
  batch_year:      number;
  version:         number;
  status:          CurriculumStatus;
  notes:           string | null;
  created_at:      string;
  updated_at:      string;
}

export interface Semester {
  id:         string;
  number:     number;
  label:      string;
  created_at: string;
}

export interface Course {
  id:          string;
  code:        string;
  title:       string;
  category:    CourseCategory;
  description: string | null;
  created_at:  string;
  updated_at:  string;
}

export interface CurriculumCourse {
  id:                    string;
  curriculum_version_id: string;
  semester_id:           string;
  course_id:             string;
  credits:               number;
  category_override:     CourseCategory | null;
  assessment_scheme_id:  string | null;
  is_optional:           boolean;
  display_order:         number | null;
  created_at:            string;
  updated_at:            string;
}

export interface AssessmentScheme {
  id:            string;
  regulation_id: string;
  name:          string;
  version:       number;
  description:   string | null;
  status:        AssessmentSchemeStatus;
  rules_config:  Record<string, unknown>;
  created_at:    string;
  updated_at:    string;
}

export interface AssessmentComponent {
  id:                   string;
  assessment_scheme_id: string;
  component_code:       string;
  label:                string;
  maximum_marks:        number;
  is_required:          boolean;
  display_order:        number;
  config:               Record<string, unknown>;
  created_at:           string;
  updated_at:           string;
}

export interface GradingScheme {
  id:            string;
  regulation_id: string;
  name:          string;
  version:       number;
  description:   string | null;
  status:        GradingSchemeStatus;
  boundary_rule: string;
  notes:         string | null;
  created_at:    string;
  updated_at:    string;
}

export interface GradePoint {
  id:                string;
  grading_scheme_id: string;
  grade:             string;
  grade_point:       number;
  lower_bound:       number;
  upper_bound:       number;
  is_pass:           boolean;
  display_order:     number;
  notes:             string | null;
  created_at:        string;
}

export interface AcademicRuleSet {
  id:            string;
  regulation_id: string;
  name:          string;
  version:       number;
  status:        AcademicRuleStatus;
  config:        Record<string, unknown>;
  source_ref:    string | null;
  verified_by:   string | null;
  verified_at:   string | null;
  created_at:    string;
  updated_at:    string;
}

// ─── Student data tables ─────────────────────────────────────────────────────

export interface Profile {
  id:           string;   // = auth.users.id
  display_name: string | null;
  avatar_url:   string | null;
  created_at:   string;
  updated_at:   string;
}

export interface StudentAcademicProfile {
  id:                    string;
  profile_id:            string;
  curriculum_version_id: string | null;
  admission_year:        number;
  current_semester:      number;
  university_name:       string | null;
  college_name:          string | null;
  programme_name:        string | null;
  department_name:       string | null;
  regulation_name:       string | null;
  total_credits:         number | null;
  target_cgpa:           number | null;
  is_active:             boolean;
  created_at:            string;
  updated_at:            string;
}

export interface SemesterResult {
  id:                           string;
  profile_id:                   string;
  student_academic_profile_id:  string | null;
  semester_id:                  string | null;
  semester_number:               number;
  sgpa_direct:                  number | null;
  total_credits_direct:         number | null;
  entry_source:                 EntrySource;
  result_type:                  ResultType;
  exam_session:                 string | null;
  academic_year:                string | null;
  notes:                        string | null;
  created_at:                   string;
  updated_at:                   string;
}

export interface CourseResult {
  id:                    string;
  semester_result_id:    string;
  profile_id:            string;
  curriculum_course_id:  string | null;
  course_code:           string | null;
  course_title:          string | null;
  credits:               number | null;
  grade:                 string | null;
  grade_point:           number | null;
  total_marks:           number | null;
  result_status:         ResultStatus;
  entry_source:          EntrySource;
  result_type:           ResultType;
  attempt_number:        number;
  is_current_attempt:    boolean;
  created_at:            string;
  updated_at:            string;
}

export interface CurrentMark {
  id:                       string;
  profile_id:               string;
  course_result_id:         string;
  assessment_component_id:  string | null;
  component_code:           string | null;
  entry_type:               MarkEntryType;
  marks_obtained:           number;
  maximum_marks:            number;
  notes:                    string | null;
  created_at:               string;
  updated_at:               string;
}

export interface Scenario {
  id:                 string;
  profile_id:         string;
  semester_result_id: string | null;
  name:               string;
  color:              string | null;
  input_snapshot:     Record<string, unknown>;
  output_snapshot:    Record<string, unknown>;
  engine_version:     string | null;
  is_active:          boolean;
  created_at:         string;
  updated_at:         string;
}

export interface Upload {
  id:              string;
  profile_id:      string;
  storage_path:    string;
  original_name:   string | null;
  mime_type:       string | null;
  file_size_bytes: number | null;
  status:          UploadStatus;
  semester_number: number | null;
  ocr_output:      Record<string, unknown> | null;
  error_message:   string | null;
  created_at:      string;
  updated_at:      string;
}

export interface ActivityLogEntry {
  id:          string;
  profile_id:  string;
  action:      string;
  entity_type: string | null;
  entity_id:   string | null;
  metadata:    Record<string, unknown>;
  created_at:  string;
}

// ─── Career Intelligence tables ───────────────────────────────────────────────

export interface ResumeRow {
  id:              string;
  profile_id:      string;
  file_name:       string;
  mime_type:       string | null;
  file_size_bytes: number | null;
  storage_path:    string;
  extracted_text:  string | null;
  page_count:      number | null;
  target_role:     string | null;
  created_at:      string;
  updated_at:      string;
}

export interface ResumeAnalysisRow {
  id:          string;
  resume_id:   string | null;
  profile_id:  string;
  resume_name: string;
  score:       number;
  grade:       string;
  provider:    string;
  model:       string | null;
  target_role: string | null;
  analysis:    Record<string, unknown>;
  created_at:  string;
}

export interface CareerHistoryRow {
  id:           string;
  profile_id:   string;
  resume_id:    string | null;
  analysis_id:  string | null;
  resume_name:  string;
  score:        number;
  skills_found: number;
  top_skill:    string;
  provider:     string;
  created_at:   string;
}

export interface SkillsAssessmentRow {
  id:                   string;
  profile_id:           string;
  analysis_id:          string | null;
  target_role:          string | null;
  technical_skills:     unknown[];
  soft_skills:          unknown[];
  tool_skills:          unknown[];
  skill_gaps:           unknown[];
  recommended_skills:   unknown[];
  self_assessed_skills: unknown[];
  readiness_score:      number | null;
  notes:                string | null;
  created_at:           string;
  updated_at:           string;
}
