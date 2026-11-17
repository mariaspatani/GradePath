# 06 -- Academic Calculation Engine

## 1. Purpose

The academic engine calculates assessment totals, subject outcomes, SGPA
and CGPA using a selected, verified academic configuration.

It must be deterministic, independently testable and separate from React
components and database access.

## 2. Input model

A calculation request should include: - Regulation/rule-set version. -
Curriculum version. - Semester. - Course records and credits. - Course
categories. - Assessment scheme for each course. - Assessment values and
entry types. - Existing result attempts where relevant.

## 3. Assessment calculation

For each subject: 1. Load the applicable assessment scheme. 2. Validate
all component marks. 3. Apply configured weights, conversions or
aggregation rules. 4. Apply required rounding at the prescribed stage.
5. Check component-level and aggregate pass conditions. 6. Produce a
subject outcome and explanation.

Do not assume a simple sum is correct for every scheme. The assessment
scheme must describe the actual transformation.

## 4. Grade mapping

Map the calculated score to the configured grade bands.

Validate: - Score range. - Inclusive/exclusive boundaries. - Decimal
handling. - Special grades. - Fail or absent states. - Whether a grade
point exists.

If the score cannot be mapped because the configuration is incomplete,
return a configuration error rather than guessing.

## 5. General SGPA pattern

A common credit-weighted structure is:

`SGPA = sum(credits × grade_point) / sum(included credits)`

The exact included-course set and treatment of special cases must be
provided by the selected rule set.

Return: - Numerator. - Denominator. - Included courses. - Excluded
courses and reasons. - Final value. - Display value after prescribed
rounding.

## 6. General CGPA pattern

A common cumulative weighted structure is:

`CGPA = sum(included credits × grade_point) / sum(included credits)`

The actual KTU regulation may prescribe specific handling for attempts,
semesters, exclusions or other cases. Implement that rule explicitly.

If only semester SGPA is stored, do not calculate a simple arithmetic
average unless that is the verified rule. Use the applicable semester
credit weights and known calculation rules.

## 7. Incomplete data

Possible states: - Complete: all required inputs are present. - Partial:
some subjects or required components are missing. - Invalid: one or more
inputs violate rules. - Indeterminate: configuration or result
information is insufficient.

Do not silently treat missing marks as zero. A user may optionally
explore a clearly labelled hypothetical zero-mark scenario, but it must
not replace missing data in the saved baseline.

## 8. TypeScript interface sketch

``` ts
export type AssessmentValue = {
  componentCode: string;
  obtained: number;
  maximum: number;
  entryType: "actual" | "expected";
};

export type CourseCalculationInput = {
  courseId: string;
  credits: number;
  category: string;
  assessmentSchemeId: string;
  assessments: AssessmentValue[];
};

export type CalculationWarning = {
  code: string;
  message: string;
};

export type CourseCalculationResult = {
  courseId: string;
  total?: number;
  grade?: string;
  gradePoint?: number;
  status: "complete" | "partial" | "invalid" | "indeterminate";
  warnings: CalculationWarning[];
};
```

This is a starting interface, not a complete regulation model.

## 9. Suggested functions

``` ts
validateAssessmentInput()
calculateAssessmentTotal()
evaluatePassConditions()
mapScoreToGrade()
calculateCourseOutcome()
calculateSemesterSGPA()
calculateCumulativeCGPA()
explainCalculation()
```

Each function should accept configuration explicitly. Avoid hidden
global constants for grade bands or marks.

## 10. Error handling

Use typed errors for: - Missing rule set. - Unpublished curriculum. -
Invalid mark range. - Missing required component. - Unknown course. -
Missing credit. - Invalid grade band configuration. - Unsupported
repeat-course case.

## 11. Testing requirements

For each supported regulation: - Test grade boundaries. - Test exact
maximum and minimum marks. - Test pass/fail conditions. - Test course
exclusions. - Test SGPA with unequal credits. - Test CGPA with unequal
semester credits. - Test repeat/supplementary rules. - Test rounding. -
Test incomplete records. - Compare against verified official examples.

## 12. Explainability

Every result should be able to show: - Input values. - Assessment
transformations. - Subject total. - Grade mapping. - Credit
contribution. - Included/excluded course list. - Formula and final
rounding. - Configuration version.

Never present a calculation as official unless it is an imported and
verified official result.
