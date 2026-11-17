# 11 -- Development Roadmap

## Delivery strategy

Build GradePath in vertical slices. Each phase should produce a working,
testable capability rather than only disconnected UI screens.

## Phase 0 -- Research and rule verification

Tasks: - Identify official KTU regulations to support. - Collect
official curriculum documents by department and admission batch. -
Verify assessment schemes. - Verify grade scales and pass
requirements. - Verify SGPA/CGPA rules and special cases. - Create a
source register. - Prepare trusted calculation examples.

Exit criteria: - A clearly bounded first supported regulation/programme
set. - No unresolved critical academic rule assumptions.

## Phase 1 -- Project foundation

Tasks: - Initialize Next.js and TypeScript. - Configure Tailwind and UI
library. - Configure linting and formatting. - Create Supabase
project. - Configure local, staging and production environments. - Add
authentication. - Create protected application layout.

Exit criteria: - Student can register, sign in and access a protected
dashboard shell.

## Phase 2 -- Academic configuration

Tasks: - Design migrations. - Create university, programme, department
and regulation tables. - Create curriculum, course and semester
tables. - Create assessment and grade configuration tables. - Seed only
verified academic data. - Add admin draft and publish flow.

Exit criteria: - A student profile can load its supported semester
curriculum.

## Phase 3 -- Student records

Tasks: - Create academic profile flow. - Create semester records. -
Implement manual SGPA entry. - Implement subject-wise grade entry. - Add
edit and validation states.

Exit criteria: - Student can maintain previous semester records
securely.

## Phase 4 -- Calculation engine

Tasks: - Implement assessment transformation. - Implement grade
mapping. - Implement pass conditions. - Implement SGPA. - Implement
CGPA. - Implement exclusions and repeat rules where verified. - Add
reference tests and explanation output.

Exit criteria: - Calculations match verified examples for every enabled
configuration.

## Phase 5 -- Current semester marks

Tasks: - Load configured course assessment forms. - Save actual internal
marks. - Save expected marks separately. - Support theory and practical
schemes. - Show completion status.

Exit criteria: - Student can enter and edit all configured assessment
inputs.

## Phase 6 -- Prediction and planning

Tasks: - Implement baseline prediction. - Implement scenario duplication
and editing. - Compare scenarios. - Implement target CGPA and required
performance calculations. - Display assumptions and warnings.

Exit criteria: - Student can explore scenarios without altering
historical records.

## Phase 7 -- Dashboard and analytics

Tasks: - Build academic summary cards. - Add semester SGPA chart. - Add
CGPA progression. - Add grade distribution. - Add target progress. -
Distinguish actual and projected values.

Exit criteria: - Dashboard reflects saved data and calculation snapshots
accurately.

## Phase 8 -- OCR

Tasks: - Add private upload. - Add processing job. - Integrate OCR. -
Parse candidate fields. - Match subjects. - Build review and
confirmation UI. - Add cleanup and retention policies.

Exit criteria: - OCR candidates are never saved as verified without user
confirmation.

## Phase 9 -- Hardening and release

Tasks: - RLS review. - Authorization tests. - Calculation regression
tests. - Accessibility and responsive checks. - Error monitoring. -
Backups and restore test. - Production deployment. - User documentation.

Exit criteria: - Release checklist approved and known limitations
documented.

## Suggested priority

P0: rule verification, database foundations, calculation engine
correctness, privacy.

P1: authentication, manual records, current marks entry, prediction and
dashboard.

P2: OCR, advanced analytics and convenience improvements.

## Work tracking

Update `PROGRESS.md` after each meaningful task. Do not mark a feature
complete until its tests and acceptance criteria pass.
