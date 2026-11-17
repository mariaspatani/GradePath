# 01 -- Complete Workflow

## 1. End-to-end student journey

``` mermaid
flowchart TD
    A[Visit GradePath] --> B[Register or Sign in]
    B --> C[Create Academic Profile]
    C --> D[Select University, Programme, Department and Regulation]
    D --> E[Load Available Curriculum]
    E --> F[Select Current Semester]
    F --> G[Add Previous Semester Records]
    G --> H{Entry method}
    H -->|Manual| I[Enter SGPA or Subject Results]
    H -->|Upload| J[Upload Marksheet]
    J --> K[OCR Extraction]
    K --> L[Review and Correct Extracted Data]
    I --> M[Validate and Save Records]
    L --> M
    M --> N[Enter Current Semester Marks]
    N --> O[Validate Assessment Components]
    O --> P[Enter Expected External Marks]
    P --> Q[Run Calculation Engine]
    Q --> R[View Predicted Grades, SGPA and CGPA]
    R --> S[Change Marks and Compare Scenarios]
    S --> T[Set Target CGPA]
    T --> U[View Dashboard and Progress]
```

## 2. Registration and authentication

1.  Student opens the landing page.
2.  Student registers using the supported authentication method.
3.  Authentication provider verifies the account.
4.  The application creates or initializes the student's profile.
5.  Student is redirected to academic setup.
6.  Unauthenticated users cannot access protected student routes.

## 3. Academic profile setup

Collect only the information required to identify the academic
configuration:

-   University.
-   Programme.
-   Department.
-   Admission/batch year.
-   Regulation.
-   Current semester.

The server validates that the selected combination is supported. If a
curriculum has not yet been verified and published, show that it is
unavailable rather than loading a similar regulation.

## 4. Curriculum loading

1.  Frontend requests the curriculum for the selected profile and
    semester.
2.  Backend checks the active, published curriculum version.
3.  Backend returns course code, title, credits, course category and
    applicable assessment scheme.
4.  UI displays the subjects.
5.  Student confirms the semester setup.

The curriculum must be immutable once used for finalized historical
calculations. Corrections should create a new version with an effective
period.

## 5. Previous semester records

Students can use either or both methods.

### Manual semester SGPA entry

1.  Select a completed semester.
2.  Choose "Enter SGPA".
3.  Enter the SGPA and the required credit information if the
    calculation method needs it.
4.  Mark the record as self-reported.
5.  Save after validation.

### Subject-wise entry

1.  Select the semester.
2.  Load its curriculum.
3.  Enter grade or marks for each subject.
4.  Confirm credits and subject category.
5.  Validate and save.

### Marksheet upload (later phase)

1.  Select semester and upload a PDF or image.
2.  File is stored in private storage.
3.  Processing service extracts candidate fields.
4.  Student reviews each extracted value.
5.  Student corrects uncertain or unmatched values.
6.  Student confirms the import.
7.  Verified records are saved with source-document reference.

## 6. Current semester setup and marks entry

1.  Student opens the current semester.
2.  GradePath loads the configured subjects.
3.  Student opens a subject.
4.  UI displays only assessment components defined for that subject's
    scheme.
5.  Student enters obtained marks and maximum marks are shown.
6.  Server validates each value and saves it.
7.  Student repeats for theory, practical, integrated or other
    applicable courses.

Do not assume all courses have the same internal/external split or
component names.

## 7. Expected examination marks

1.  Student enters an expected external mark for each applicable
    subject.
2.  The system labels it as an estimate, not an obtained mark.
3.  The engine combines it with known assessment marks according to the
    applicable scheme.
4.  The engine evaluates pass conditions, grade mapping and credit
    contribution.
5.  Missing required inputs are reported; they must not be silently
    treated as zero.

## 8. Results and prediction

Display separately:

-   Verified historical result.
-   Student-entered current assessment marks.
-   Expected marks.
-   Projected subject total.
-   Projected grade/grade point, if determinable.
-   Projected SGPA.
-   Projected CGPA.
-   Missing assumptions and warnings.

The result screen should show the calculation breakdown and the academic
configuration version used.

## 9. Scenario workflow

1.  Student saves a baseline set of expected marks.
2.  Student duplicates it into a scenario.
3.  Student changes one or more expected marks.
4.  Server recalculates the scenario.
5.  UI compares baseline and scenario outcomes.
6.  Student can rename, save or delete their own scenarios.

Scenario changes must not overwrite verified historical results or the
baseline assessment entries.

## 10. Target CGPA workflow

1.  Student selects a target CGPA.
2.  System identifies completed credits and remaining curriculum
    credits.
3.  System applies the correct regulation-specific cumulative formula.
4.  System calculates the required future performance if mathematically
    feasible.
5.  If the target is impossible under the available credit structure,
    explain why.
6.  Show assumptions and do not imply that all future semesters have
    equal credits.

## 11. Administrator workflow

``` mermaid
flowchart TD
    A[Admin Sign In] --> B[Open Academic Configuration]
    B --> C[Create or Edit Draft Regulation]
    C --> D[Add Programme and Department]
    D --> E[Add Curriculum and Semester Courses]
    E --> F[Configure Credits and Course Categories]
    F --> G[Configure Assessment Schemes]
    G --> H[Configure Grade Scale and Pass Rules]
    H --> I[Run Validation and Reference Tests]
    I --> J{Approved?}
    J -->|No| C
    J -->|Yes| K[Publish Version]
    K --> L[Available to Eligible Student Profiles]
```

Admin changes should be audited. Publishing a new configuration must not
silently alter previously calculated historical records.

## 12. Key workflow states

-   `draft`: student or administrator has started an entry.
-   `pending_review`: uploaded data awaits student verification.
-   `verified`: student has confirmed imported or manually entered data.
-   `calculated`: calculation completed with a known configuration.
-   `incomplete`: required inputs are missing.
-   `invalid`: data violates configured rules.
-   `published`: academic configuration is available for use.

Use explicit state transitions and timestamps.
