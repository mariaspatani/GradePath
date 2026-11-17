# Module: Current Semester Marks Entry

## Objective
Allow students to enter internal, series,
assignment and practical marks.

## User Workflow
1. Student selects current semester.
2. System loads subjects from curriculum.
3. Student selects a subject.
4. System displays applicable assessments.
5. Student enters obtained marks.
6. System validates and saves the data.

## Frontend
- Subject selection component
- Marks entry form
- Marks summary component

## Backend
- Fetch semester subjects
- Validate assessment marks
- Save marks
- Retrieve existing marks

## Database
- student_semesters
- assessment_entries
- curriculum
- assessment_schemes

## Validation
- Marks cannot exceed maximum marks.
- Required fields must be completed.
- Assessment rules depend on regulation.

## Completion Criteria
- Student can save marks.
- Student can edit marks.
- Correct subjects are displayed.
- Invalid marks are rejected.
