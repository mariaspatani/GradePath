# 00 -- Project Overview

## 1. Product summary

GradePath is a web application that helps KTU students maintain academic
records, calculate SGPA and CGPA, explore possible examination outcomes
and plan academic targets.

**Tagline:** Calculate. Track. Predict. Improve.

GradePath is an academic planning tool. Its projections are estimates
based on student-entered assumptions and are not official university
results or guarantees.

## 2. Problem

Students often use separate calculators, spreadsheets and manual
calculations to track their results. They may not know how current
internal marks and expected university examination marks could affect
subject grades, semester SGPA or cumulative CGPA.

## 3. Goals

-   Maintain a reliable semester-wise academic record.
-   Support different verified KTU regulations and curricula.
-   Load subjects and credits from the selected academic configuration.
-   Support manual previous-result entry.
-   Add secure marksheet upload and OCR with user verification.
-   Calculate grades, SGPA and CGPA using versioned rules.
-   Allow students to enter expected marks and compare scenarios.
-   Calculate marks or future performance needed for a target.
-   Present academic progress through understandable visualizations.

## 4. Non-goals for the first release

-   Guaranteeing a student's final university result.
-   Automatically predicting exam marks using machine learning.
-   Supporting every university at launch.
-   Treating OCR output as verified without user confirmation.
-   Publishing or sharing student marksheets publicly.
-   Replacing official KTU result portals or academic records.

## 5. Users and roles

### Student

-   Owns and manages their academic profile.
-   Adds semester records and assessment marks.
-   Uploads documents.
-   Runs predictions and saves scenarios.
-   Views their own analytics and reports.

### Administrator

-   Manages approved regulations, curriculum, courses, assessment
    schemes and grade scales.
-   Publishes configuration versions after verification.
-   Reviews configuration quality and audit history.
-   Does not automatically gain access to private student marksheets.

### System operator

-   Manages deployment, monitoring, backups and operational incidents.
-   Has only the minimum production access required.

## 6. Product principles

1.  **Accuracy before convenience:** never guess academic rules.
2.  **Configuration over hardcoding:** regulations and curricula are
    data.
3.  **Explainability:** show how an estimate was calculated.
4.  **Privacy by default:** academic records are private.
5.  **Student confirmation:** imported data must be reviewed.
6.  **Version stability:** historical results retain the rules used to
    calculate them.
7.  **Graceful uncertainty:** missing data must be visible, not silently
    assumed.

## 7. MVP scope

### Required

-   Authentication and profile setup.
-   KTU academic profile selection.
-   Curriculum lookup for configured programmes and regulations.
-   Manual previous semester SGPA or subject-grade entry.
-   Current semester assessment entry.
-   Rule-based grade, SGPA and CGPA calculations.
-   Scenario-based prediction.
-   Basic dashboard and target CGPA calculation.
-   Admin configuration workflow.
-   Automated tests and access control.

### Later

-   OCR marksheet extraction.
-   Advanced trend analysis.
-   Statistical prediction with uncertainty.
-   More universities.
-   Mobile application.

## 8. Success criteria

-   Calculations match verified reference examples exactly, subject to
    documented rounding rules.
-   Students cannot access another student's records.
-   Invalid marks and incomplete academic configurations are rejected
    clearly.
-   Students can complete the main workflow without administrator
    assistance.
-   Every prediction displays its assumptions and is distinguishable
    from an official result.
