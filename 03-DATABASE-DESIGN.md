# 03 -- Database Design

## 1. Design principles

-   Use PostgreSQL through Supabase.
-   Use UUID primary keys for application entities.
-   Use foreign keys and unique constraints.
-   Store marks using numeric types with explicit maximum marks.
-   Store academic configuration as versioned records.
-   Keep student-owned data separate from shared academic configuration.
-   Apply Row Level Security (RLS) to all student-owned tables.
-   Never rely only on frontend filtering for privacy.

This is a logical schema proposal. Final SQL should be created after
validating all supported KTU use cases.

## 2. Main entity groups

### Academic configuration

  ------------------------------------------------------------------------
  Table                   Purpose                 Important fields
  ----------------------- ----------------------- ------------------------
  universities            University master       id, name, code

  programmes              Programme master        id, university_id, name,
                                                  code

  departments             Department master       id, university_id, name,
                                                  code

  regulations             Regulation versions     id, university_id, code,
                                                  title, status

  curriculum_versions     Versioned curriculum    id, regulation_id,
                                                  programme_id,
                                                  department_id,
                                                  batch_year, version,
                                                  status

  semesters               Semester master         id, number, label

  courses                 Reusable course         id, code, title,
                          catalogue               category

  curriculum_courses      Course offered in a     id,
                          curriculum semester     curriculum_version_id,
                                                  semester_id, course_id,
                                                  credits,
                                                  assessment_scheme_id

  assessment_schemes      Assessment rule set     id, regulation_id, name,
                                                  version

  assessment_components   Components within a     id,
                          scheme                  assessment_scheme_id,
                                                  component_code,
                                                  maximum_marks, required

  grade_scales            Grade scale             id, regulation_id,
                                                  version

  grade_scale_bands       Mark/score range to     id, grade_scale_id,
                          grade mapping           lower_bound,
                                                  upper_bound, grade,
                                                  grade_point

  academic_rule_sets      Pass, exclusion,        id, regulation_id,
                          rounding and            version, configuration
                          calculation rules       
  ------------------------------------------------------------------------

### Student records

  -------------------------------------------------------------------------------
  Table                       Purpose                 Important fields
  --------------------------- ----------------------- ---------------------------
  profiles                    Student profile         id linked to auth user,
                                                      display_name

  student_academic_profiles   Student's programme and id, profile_id,
                              regulation              curriculum_version_id,
                                                      admission_year,
                                                      current_semester

  student_semesters           One student's semester  id, profile_id,
                              record                  semester_id, status

  student_course_results      Subject-level result    id, student_semester_id,
                                                      curriculum_course_id,
                                                      result_source, status

  assessment_entries          Obtained/expected       id,
                              assessment values       student_course_result_id,
                                                      assessment_component_id,
                                                      marks_obtained, entry_type

  uploaded_documents          Uploaded files and      id, profile_id,
                              processing state        storage_path, mime_type,
                                                      status

  extraction_candidates       OCR candidate values    id, uploaded_document_id,
                                                      field_name,
                                                      extracted_value, confidence

  prediction_scenarios        Saved student scenarios id, profile_id,
                                                      student_semester_id, name

  scenario_marks              Scenario-specific marks id, prediction_scenario_id,
                                                      course_result_id,
                                                      component_id, marks

  calculation_runs            Calculation snapshots   id, profile_id,
                                                      calculation_type,
                                                      config_version_id,
                                                      input_snapshot,
                                                      output_snapshot
  -------------------------------------------------------------------------------

## 3. Relationship overview

``` mermaid
erDiagram
    UNIVERSITIES ||--o{ REGULATIONS : has
    UNIVERSITIES ||--o{ DEPARTMENTS : has
    UNIVERSITIES ||--o{ PROGRAMMES : offers
    REGULATIONS ||--o{ CURRICULUM_VERSIONS : governs
    DEPARTMENTS ||--o{ CURRICULUM_VERSIONS : owns
    PROGRAMMES ||--o{ CURRICULUM_VERSIONS : defines
    CURRICULUM_VERSIONS ||--o{ CURRICULUM_COURSES : contains
    COURSES ||--o{ CURRICULUM_COURSES : mapped_as
    SEMESTERS ||--o{ CURRICULUM_COURSES : scheduled_in
    ASSESSMENT_SCHEMES ||--o{ CURRICULUM_COURSES : applies
    ASSESSMENT_SCHEMES ||--o{ ASSESSMENT_COMPONENTS : contains
    GRADE_SCALES ||--o{ GRADE_SCALE_BANDS : defines
    PROFILES ||--o{ STUDENT_ACADEMIC_PROFILES : configures
    PROFILES ||--o{ STUDENT_SEMESTERS : records
    STUDENT_SEMESTERS ||--o{ STUDENT_COURSE_RESULTS : contains
    CURRICULUM_COURSES ||--o{ STUDENT_COURSE_RESULTS : identifies
    STUDENT_COURSE_RESULTS ||--o{ ASSESSMENT_ENTRIES : has
    PROFILES ||--o{ UPLOADED_DOCUMENTS : uploads
    PROFILES ||--o{ PREDICTION_SCENARIOS : owns
```

## 4. Important constraints

-   A curriculum course must belong to one curriculum version and
    semester.
-   Course code uniqueness should be scoped appropriately; the same code
    may appear in different regulations or programmes.
-   Credits must be non-negative and must follow verified curriculum
    rules.
-   Marks must be between zero and the configured maximum, unless a
    documented rule allows another representation.
-   A student must not create records for another profile.
-   A published configuration should not be edited in place; create a
    new version.
-   Prevent duplicate student result records for the same
    semester/course unless attempts are explicitly modelled.
-   Store attempt number and result status if supplementary or repeated
    attempts are supported.
-   Preserve original imported document references where needed.

## 5. Historical calculation snapshots

For reproducibility, store: - Configuration version ID. - Input
snapshot. - Output snapshot. - Calculation engine version. - Calculation
timestamp. - Warnings and assumptions.

Do not use a new regulation configuration to silently recalculate old
results.

## 6. Security and RLS

Student-owned tables: - A student can select, insert, update and delete
only their own permitted records. - `profile_id` must be checked against
`auth.uid()` through a secure policy or ownership relationship. -
Scenario and document access must follow the same ownership boundary.

Shared academic configuration: - Students may read published
configurations. - Only authorized administrators may create or publish
configurations.

Storage: - Use a private bucket. - Restrict file access to the owner and
explicitly authorized processing service. - Use short-lived signed URLs
where needed. - Never expose service-role keys in the browser.

## 7. Data retention

Define a retention policy for uploaded documents, OCR candidates and
calculation snapshots. Allow students to delete documents where legally
and operationally appropriate, while preserving only records required
for account integrity or audit obligations.
