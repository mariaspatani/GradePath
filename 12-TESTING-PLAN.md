# 12 -- Testing Plan

## 1. Testing goals

-   Ensure academic calculations are correct.
-   Ensure students cannot access other students' data.
-   Ensure invalid or incomplete data is handled safely.
-   Ensure regulation changes do not corrupt historical calculations.
-   Ensure predictions are clearly labelled and reproducible.

## 2. Unit tests

### Assessment engine

-   Minimum valid mark.
-   Maximum valid mark.
-   Negative mark rejection.
-   Mark above maximum rejection.
-   Missing required component.
-   Weighted or transformed assessment rule.
-   Required rounding stage.

### Grade engine

-   Every grade boundary.
-   Value immediately below a boundary.
-   Exact boundary.
-   Value immediately above a boundary.
-   Special grade states.
-   Invalid configuration.

### SGPA and CGPA

-   Equal and unequal credits.
-   Included and excluded courses.
-   Incomplete semester.
-   Failed course.
-   Repeated course.
-   Supplementary attempt.
-   Rounding.
-   No valid credit denominator.

Test expected results must come from verified official examples.

## 3. Integration tests

-   Student profile to curriculum lookup.
-   Curriculum to assessment form.
-   Assessment save and reload.
-   Previous semester record creation.
-   Calculation request and snapshot persistence.
-   Scenario creation and comparison.
-   Admin draft validation and publication.
-   Document upload and confirmation.

## 4. Security tests

-   Student A cannot read Student B's profile.
-   Student A cannot read Student B's results.
-   Student A cannot read Student B's uploaded documents.
-   Student cannot modify academic configuration.
-   Non-admin cannot publish a regulation.
-   Forged profile IDs are rejected.
-   Private storage objects cannot be accessed publicly.
-   Service-role credentials are never present in client bundles.

## 5. UI tests

-   Registration and login.
-   Academic setup validation.
-   Manual result entry.
-   Marks entry.
-   Missing-data messages.
-   Scenario editing.
-   Mobile layout.
-   Keyboard navigation.
-   Accessible labels and error messages.

## 6. Regression testing

Whenever an academic rule or engine function changes: 1. Run all unit
tests. 2. Run reference calculation suite. 3. Compare snapshots. 4.
Review any changed output. 5. Record why the change is correct. 6. Do
not deploy if unexplained calculation differences remain.

## 7. Acceptance criteria

A release candidate must: - Pass all critical calculation tests. - Pass
student ownership and RLS tests. - Show calculation assumptions. -
Handle missing configuration safely. - Distinguish actual, self-reported
and projected data. - Have no known critical security issue.
