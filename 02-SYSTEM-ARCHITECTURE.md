# 02 -- System Architecture

## 1. Architecture overview

GradePath uses a modular full-stack architecture. The web application is
built with Next.js and TypeScript, Supabase provides PostgreSQL,
authentication and private file storage, and the academic engine is a
separately testable TypeScript module.

``` mermaid
flowchart TB
    U[Student / Admin Browser] --> FE[Next.js UI]
    FE --> AUTH[Supabase Auth]
    FE --> API[Next.js Server Actions / Route Handlers]
    API --> AUTHZ[Authorization and Validation]
    AUTHZ --> DB[(Supabase PostgreSQL)]
    AUTHZ --> ENGINE[Academic Calculation Engine]
    AUTHZ --> STORAGE[Private Supabase Storage]
    STORAGE --> OCR[OCR Processing Service]
    OCR --> REVIEW[Extraction Review]
    REVIEW --> DB
    ENGINE --> DB
    ENGINE --> RESULT[Calculation and Prediction Results]
    RESULT --> FE
```

## 2. Frontend

Responsibilities: - Render public and authenticated pages. - Collect and
validate user input for usability. - Display curriculum and academic
records. - Present calculation breakdowns and analytics. - Handle
loading, empty, error and success states.

The frontend is not trusted for security or final calculation
validation. All sensitive operations and authoritative calculations must
be validated server-side.

## 3. Backend

Use Next.js Route Handlers or Server Actions for: - Profile
operations. - Curriculum retrieval. - Semester and course result
management. - Assessment mark validation. - Calculation requests. -
Scenario management. - Document upload orchestration. - Admin
configuration operations.

Keep route handlers thin. Put reusable business logic in services and
the academic engine.

## 4. Academic engine

The academic engine should be pure TypeScript where possible.

Inputs: - Verified regulation configuration. - Curriculum/course
configuration. - Assessment entries. - Student result records. -
Scenario assumptions.

Outputs: - Component totals. - Subject totals. - Pass/fail or
indeterminate status. - Grade and grade point, where rules permit. -
Credit contribution. - SGPA/CGPA and explanatory breakdown. - Validation
warnings.

The engine should not directly access the database or browser.

## 5. Suggested source organization

``` text
src/
  app/
  components/
  features/
    profile/
    curriculum/
    results/
    assessments/
    predictions/
    analytics/
    admin/
  lib/
    supabase/
    validation/
    auth/
  services/
  academic-engine/
    config/
    assessment/
    grading/
    sgpa/
    cgpa/
    prediction/
    validation/
  types/
  tests/
```

## 6. Data flow principles

-   Browser submits user intent and input.
-   Server authenticates the user.
-   Server authorizes access to the target resource.
-   Server validates payload and academic configuration.
-   Server invokes the academic engine.
-   Server persists appropriate records and calculation metadata.
-   Server returns a typed response.
-   UI renders the response and its assumptions.

## 7. Configuration versioning

Every published academic configuration should have: - Unique
identifier. - Regulation identifier. - Version number. - Effective
academic period. - Status: draft, published, retired. - Source document
references. - Verification notes. - Created and published timestamps.

Calculation records should reference the exact configuration version
used.

## 8. Reliability and observability

-   Log application errors without logging sensitive marksheet contents.
-   Add request IDs for tracing.
-   Monitor failed uploads and OCR jobs.
-   Track calculation failures and invalid configuration errors.
-   Back up database data.
-   Provide a recovery plan for failed deployments.
