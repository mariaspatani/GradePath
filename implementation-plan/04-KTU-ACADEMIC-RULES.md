# 04 -- KTU Academic Rules and Configuration

## 1. Purpose

This document defines how GradePath represents KTU academic rules. It is
not itself an official statement of KTU rules.

**Critical:** Do not activate a regulation until its official
curriculum, assessment scheme, grading scale, passing criteria, credit
rules, exclusions and rounding conventions have been checked against
authoritative KTU documents.

## 2. Regulations and curriculum

A regulation is not merely a label. It identifies a collection of
academic rules that may include: - Programme structure. - Semester-wise
curriculum. - Course credits. - Course categories. - Assessment
components. - Grade scale. - Pass requirements. - SGPA and CGPA rules. -
Repeat and supplementary examination treatment.

A curriculum version should be associated with the programme,
department, admission/batch period and regulation.

## 3. Course categories

The data model should be flexible enough to represent: - Theory. -
Laboratory/practical. - Integrated theory and practical. - Project. -
Seminar. - Audit or non-credit. - Elective. - Other categories specified
by the curriculum.

Do not assume all categories contribute to SGPA or CGPA in the same way.

## 4. Assessment schemes

Represent assessment components as configurable records.

Examples of possible component types: - Internal assessment. - Series
examination. - Assignment. - Attendance. - Practical performance. -
Record. - Viva. - External university examination.

These are examples only. The exact components, weights, maximum marks
and combination rules must come from the selected official scheme.

The scheme must specify: - Component maximum marks. - Whether component
is required. - Whether components are added or transformed. - Any
weightage or normalization. - Rounding rules. - Minimum component or
aggregate requirements, if applicable. - Missing-mark treatment.

## 5. Grade scales

A grade scale should define: - Lower and upper score boundaries. - Grade
symbol. - Grade point. - Pass/fail classification. - Any special grade
or withheld result state.

Boundary handling must be unambiguous. For example, the system must know
whether a boundary is inclusive and how exact decimal values are
treated.

Never copy a grade table from one regulation to another without
verification.

## 6. Credits and grade contribution

The curriculum defines the credits associated with each course. The
academic engine uses the relevant credit and grade-point contribution
rules.

The general weighted-average pattern is:

`weighted_points = course_credits × course_grade_point`

However, the exact set of courses included in SGPA or CGPA must follow
the selected regulation. Audit, non-credit, failed, repeated and special
courses may require specific handling.

## 7. Passing and result status

Support explicit result states, such as: - Passed. - Failed. -
Incomplete. - Absent. - Withheld. - Exempted. - Not applicable.

The actual allowed states and their effects must be configured from
verified rules.

A student-entered expected mark must not be represented as a confirmed
pass or official result.

## 8. Repeated and supplementary courses

The data model should retain attempts rather than overwrite earlier
results.

For each attempt, consider: - Attempt number. - Examination session. -
Result date. - Grade/marks. - Whether the attempt is current or
superseded. - Regulation-specific rule for cumulative calculation.

The calculation engine must implement the verified KTU treatment for
repeated or supplementary courses.

## 9. Rounding and display

Separate: - Raw internal calculation precision. - Officially prescribed
rounding. - Display formatting.

Do not round intermediate values unless the official rule requires it.
Store enough precision to reproduce the final result.

## 10. Configuration approval checklist

Before publishing a regulation:

-   [ ] Official regulation document identified.
-   [ ] Applicable programme and admission batches identified.
-   [ ] Department curriculum verified.
-   [ ] All semesters and course codes checked.
-   [ ] Course credits checked.
-   [ ] Course categories checked.
-   [ ] Assessment schemes checked.
-   [ ] Grade boundaries and points checked.
-   [ ] Passing requirements checked.
-   [ ] SGPA formula and exclusions checked.
-   [ ] CGPA formula and exclusions checked.
-   [ ] Repeat/supplementary rules checked.
-   [ ] Rounding and display conventions checked.
-   [ ] Reference calculations independently verified.
-   [ ] Source and verification notes stored.

## 11. Source register

Maintain an internal source register for every published
configuration: - Document title. - Issuing authority. -
Publication/effective date. - Official URL or controlled copy
reference. - Page/section references. - Reviewer. - Verification date. -
Notes on interpretation.

Do not publish a configuration with unresolved rule ambiguity.
