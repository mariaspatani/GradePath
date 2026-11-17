# 05 -- Module Implementation Guide

Each module should be implemented as a complete vertical slice: UI,
server operation, database access, validation, permissions, tests and
documentation.

## Module 1: Authentication

### Features

-   Sign up.
-   Sign in.
-   Sign out.
-   Password reset or supported identity recovery.
-   Protected routes.

### Implementation

1.  Configure Supabase Auth.
2.  Create profile on first successful sign-in.
3.  Protect authenticated routes server-side.
4.  Handle expired sessions and errors.
5.  Test unauthorized access.

### Done when

-   User can authenticate and sign out.
-   Protected pages reject unauthenticated users.
-   Profile ownership is enforced.

## Module 2: Academic profile

### Features

-   Select university.
-   Select programme.
-   Select department.
-   Select regulation/curriculum version.
-   Select admission year and current semester.

### Implementation

1.  Load published academic configurations.
2.  Filter valid combinations.
3.  Validate selection on server.
4.  Save student academic profile.
5.  Allow changes only with clear handling of existing records.

## Module 3: Curriculum

### Features

-   Load semester subjects.
-   Display code, name, credits and category.
-   Display assessment scheme summary.

### Implementation

1.  Query curriculum version.
2.  Query semester course mappings.
3.  Join course and assessment scheme data.
4.  Return a typed response.
5.  Display unavailable curriculum state when configuration is missing.

## Module 4: Previous results

### Features

-   Direct semester SGPA entry.
-   Subject-wise grades or marks.
-   Edit and review records.
-   Source and verification status.

### Implementation

1.  Create semester record.
2.  Choose summary or detailed entry.
3.  Validate semester and subject mapping.
4.  Save values and source status.
5.  Prevent duplicate records.
6.  Display completeness and verification warnings.

## Module 5: Current semester assessments

### Features

-   Subject-specific assessment forms.
-   Internal, series, assignment and practical components where
    configured.
-   Expected external marks.
-   Save draft and edit.

### Implementation

1.  Load assessment scheme for each subject.
2.  Generate form fields from configuration.
3.  Validate marks against component maxima.
4.  Store actual, expected and scenario values distinctly.
5.  Show completion status.

## Module 6: Calculation engine

### Features

-   Assessment total.
-   Subject grade.
-   SGPA.
-   CGPA.
-   Explanation of included and excluded courses.

### Implementation

1.  Load verified rule set.
2.  Validate input completeness.
3.  Call pure calculation functions.
4.  Persist calculation snapshot.
5.  Return result and warnings.
6.  Compare output with official reference examples.

## Module 7: Prediction scenarios

### Features

-   Baseline expected marks.
-   Duplicate scenario.
-   Edit scenario marks.
-   Compare outcomes.
-   Save/delete own scenarios.

### Implementation

1.  Load baseline current-semester inputs.
2.  Clone inputs into a scenario.
3.  Apply scenario-specific changes.
4.  Recalculate using the same academic engine.
5.  Display differences.
6.  Never overwrite verified historical results.

## Module 8: Dashboard and analytics

### Features

-   Current and historical SGPA.
-   CGPA progression.
-   Grade distribution.
-   Target CGPA status.
-   Incomplete-data notices.

### Implementation

1.  Fetch authorized student records.
2.  Fetch calculation snapshots.
3.  Build chart-ready series.
4.  Display clear labels and semester ordering.
5.  Distinguish official/self-reported/projected values.

## Module 9: Admin configuration

### Features

-   Draft regulation and curriculum management.
-   Assessment and grade configuration.
-   Validation.
-   Publish and retire versions.
-   Audit history.

### Implementation

1.  Add role-based authorization.
2.  Create draft configuration.
3.  Validate references and rule completeness.
4.  Run reference calculation tests.
5.  Require explicit publication action.
6.  Record who published and when.

## Module 10: Document upload and OCR

See `10-MARKSHEET-OCR.md`.

## Cross-module requirements

Every module must include: - Loading state. - Empty state. - Validation
errors. - Server errors. - Permission checks. - Responsive design. -
Accessibility basics. - Automated tests. - Audit-relevant metadata.
