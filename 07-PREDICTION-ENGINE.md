# 07 -- Prediction Engine

## 1. Initial approach

The first version uses scenario-based prediction, not machine learning.

The student supplies expected marks. GradePath applies the selected
regulation's assessment and grading rules to estimate possible outcomes.

The system must label these as projections, not guaranteed results.

## 2. Prediction inputs

-   Current semester curriculum.
-   Course credits and categories.
-   Known internal assessment marks.
-   Known series/assignment/practical marks.
-   Student-entered expected marks.
-   Selected regulation and rule-set version.
-   Previous semester results and credits.

## 3. Prediction workflow

``` mermaid
flowchart TD
    A[Load Current Semester] --> B[Load Verified Assessment Rules]
    B --> C[Load Known Assessment Marks]
    C --> D[Student Enters Expected Marks]
    D --> E[Validate Inputs]
    E --> F[Calculate Subject Outcomes]
    F --> G[Map Grades and Grade Points]
    G --> H[Calculate Projected SGPA]
    H --> I[Combine with Previous Records]
    I --> J[Calculate Projected CGPA]
    J --> K[Show Assumptions and Warnings]
```

## 4. Baseline and scenarios

A baseline is the student's current set of expected marks.

A scenario is a separate copy of that baseline with one or more changed
values.

Example scenario names: - Conservative estimate. - Expected
performance. - Higher target. - Mathematics improvement.

The labels are user-defined and do not imply probability.

## 5. Scenario comparison

Compare: - Expected subject totals. - Expected grades. - Grade points. -
Projected SGPA. - Projected CGPA. - Changes from baseline. - Any newly
triggered pass/fail condition.

Keep the same academic configuration version for a fair comparison.

## 6. Target CGPA

Inputs: - Current verified cumulative record. - Target CGPA. - Remaining
curriculum courses/credits. - Regulation-specific cumulative rules.

The engine should determine whether the target is mathematically
feasible under the known constraints and calculate the required future
weighted performance.

Do not assume remaining semesters have equal credits.

If the student has entered only a self-reported SGPA without the
necessary credit context, explain the limitation and request the missing
information.

## 7. Required marks calculator

For a chosen target grade: 1. Load subject assessment scheme. 2.
Calculate known component contribution. 3. Determine the score boundary
for the selected grade. 4. Reverse the configured assessment
transformation where mathematically valid. 5. Calculate the required
expected component mark. 6. Check whether the required mark is within
the allowed range. 7. Display any component-level passing requirements.

If the scheme has non-linear or conditional rules, use a rule-specific
solver rather than a generic subtraction formula.

## 8. Future statistical prediction

A later version may estimate likely exam performance using a student's
historical series and internal performance.

Requirements: - Sufficient, consented and relevant data. - Clear
separation from rule-based calculations. - Training/validation
methodology. - Bias and error evaluation. - Prediction intervals or
uncertainty. - No unsupported claims of accuracy. - Student control over
use of their data.

Machine learning must never replace the official deterministic grade and
SGPA/CGPA rules.
