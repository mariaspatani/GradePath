# 08 -- UI/UX Plan

## 1. Design goals

-   Clear and student-friendly.
-   Responsive on mobile, tablet and desktop.
-   Minimal data-entry friction.
-   Distinguish actual results from estimates.
-   Explain calculation outcomes.
-   Accessible forms, labels, keyboard navigation and contrast.

## 2. Public pages

### Landing page

-   Product introduction.
-   Main benefits.
-   How it works.
-   Supported university/regulation notice.
-   Sign-up and sign-in actions.
-   Disclaimer that predictions are estimates.

### Authentication

-   Register.
-   Login.
-   Password recovery.
-   Session/error states.

## 3. Student application navigation

Suggested sidebar/navigation: - Dashboard. - Academic Profile. - My
Semesters. - Add Previous Results. - Current Semester. - SGPA
Calculator. - CGPA Planner. - Prediction Scenarios. - Analytics. -
Settings.

## 4. Dashboard layout

Suggested cards: - Latest verified SGPA. - Current projected SGPA. -
Current cumulative CGPA. - Projected CGPA. - Semester progress. -
Incomplete data alert.

Suggested charts: - Semester-wise SGPA. - CGPA progression. - Grade
distribution. - Course category performance.

Never mix projected and verified values without clear labels.

## 5. Academic setup page

Use a guided sequence: 1. University. 2. Programme. 3. Department. 4.
Admission year. 5. Regulation. 6. Current semester.

Only show valid combinations from published configuration data.

## 6. Previous results page

Offer two clear paths: - Enter SGPA manually. - Enter subject-wise
results.

Add document upload as a separate optional path when OCR is implemented.

Show record source and status: self-reported, imported pending review,
or verified by student.

## 7. Current semester page

-   Semester subject list.
-   Course code and credits.
-   Course type.
-   Assessment completion indicator.
-   Marks-entry action.
-   Current projection summary.

The form should be generated from the course assessment scheme, not a
fixed set of fields.

## 8. Subject marks form

For each component show: - Component label. - Obtained/expected marks. -
Maximum marks. - Entry type. - Validation message. - Save state.

Use clear distinctions between: - Actual marks received. - Expected
marks. - Scenario-only values.

## 9. Prediction page

Show: - Baseline inputs. - Projected subject grades. - Projected SGPA. -
Projected CGPA. - Warnings and missing inputs. - Calculation
explanation. - Save scenario action.

## 10. Target CGPA page

Show: - Current verified CGPA. - Target CGPA. - Remaining credits. -
Required future performance. - Feasibility and assumptions.

## 11. Admin pages

-   Overview.
-   Regulations.
-   Programmes and departments.
-   Curriculum versions.
-   Courses.
-   Assessment schemes.
-   Grade scales.
-   Rule validation.
-   Publication history.

## 12. Shared UI states

Every page should define: - Loading. - Empty. - Error. - Permission
denied. - Incomplete configuration. - Success. - Unsaved changes.

## 13. UX content rules

-   Use "Projected" or "Estimated" for predictions.
-   Use "Verified result" only when the source and verification state
    support it.
-   Explain unavailable calculations.
-   Do not show fake example values as real student data.
-   Include the regulation/version used for calculations.
