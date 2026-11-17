# GradePath – KTU SGPA & CGPA Calculator and Predictor

> A smart academic performance tracking and prediction platform for KTU students.

## 1. Project Overview

GradePath is a web-based academic performance management platform designed initially for students under APJ Abdul Kalam Technological University (KTU), Kerala.

The platform enables students to calculate, track, analyse and predict their Semester Grade Point Average (SGPA) and Cumulative Grade Point Average (CGPA) throughout their academic journey.

Unlike traditional SGPA calculators, GradePath provides a complete academic tracking system where students can maintain their semester-wise academic records, upload university mark lists, enter internal assessment marks, evaluate practical and theory subjects, and predict their expected academic performance before university examinations.

Students can also experiment with different expected examination scores to understand how their grades, SGPA and overall CGPA may change.

The platform will support multiple KTU departments, programmes, curricula and academic regulations through a configurable academic calculation engine.

## 2. Problem Statement

Engineering students frequently use separate calculators, spreadsheets and manual methods to calculate their SGPA and CGPA.

However, existing calculators generally focus only on mathematical calculations and do not provide a comprehensive academic performance tracking and prediction experience.

Students face several difficulties:

- Manually calculating SGPA and CGPA.
- Maintaining academic records across multiple semesters.
- Understanding how internal and external marks influence final grades.
- Predicting their semester results before university examinations.
- Determining the marks required to achieve a particular grade.
- Understanding how their current semester performance affects their overall CGPA.
- Identifying the SGPA required in upcoming semesters to reach a target CGPA.

GradePath aims to address these problems through a centralized academic performance platform.

## 3. Project Objectives

1. Develop a centralized academic performance tracking platform for KTU students.
2. Support different departments, curricula and academic regulations.
3. Allow students to upload previous semester mark lists or manually enter their academic records.
4. Calculate SGPA and CGPA using the applicable KTU academic rules.
5. Evaluate internal assessments, series examinations, assignments and practical marks.
6. Predict expected grades and SGPA based on user-provided expected examination marks.
7. Calculate projected CGPA using previous academic records and current semester performance.
8. Provide scenario-based prediction and target CGPA analysis.
9. Visualize semester-wise academic progress through interactive dashboards.
10. Provide an extensible architecture for supporting additional universities in the future.

## 4. Target Users

### Primary Users
- KTU B.Tech students.
- Students from different engineering departments.
- Students following different KTU regulations.

### Secondary Users
- Academic administrators.
- GradePath administrators responsible for maintaining curriculum and grading configurations.

## 5. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js |
| Programming Language | TypeScript |
| UI Styling | Tailwind CSS |
| UI Components | shadcn/ui |
| Backend | Next.js API Routes / Server Actions |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| File Storage | Supabase Storage |
| Charts | Recharts |
| Form Validation | Zod |
| OCR | OCR service / API |
| Deployment | Vercel |
| Version Control | Git and GitHub |

The initial academic calculation engine will be implemented using TypeScript. OCR and advanced statistical prediction can be introduced as separate services later.

## 6. Core Features

### Module 1: Student Registration and Profile Management

Students can create an account and configure their academic profile.

Profile information:

- Student name.
- Email address.
- University.
- Programme.
- Department.
- Admission year.
- Academic regulation.
- Current semester.
- Academic status.

The selected academic profile determines which curriculum, subjects, credits, assessment schemes and grading rules are available.

### Module 2: KTU Academic Configuration

The system maintains academic information centrally instead of hardcoding academic rules into the application.

Supported configurations:

- University.
- Academic regulations.
- Programmes.
- Departments.
- Semester structure.
- Subject codes and names.
- Subject credits.
- Curriculum mapping.
- Theory subjects.
- Practical subjects.
- Integrated subjects.
- Project and seminar subjects.
- Internal and external assessment schemes.
- Grade boundaries and grade points.

Each academic configuration must be associated with the applicable regulation and curriculum version.

### Module 3: Previous Semester Academic Records

Students can add their previous academic performance using two methods.

#### Option A: Marksheet Upload

Students can upload university result documents in PDF or image format.

Supported workflow:

1. Select the semester.
2. Upload the mark list.
3. Extract relevant information using OCR.
4. Identify subject names, codes, grades and available marks.
5. Match extracted subjects against the selected curriculum.
6. Display extracted information for verification.
7. Allow the student to correct incorrect or missing information.
8. Save the verified academic records.

OCR-extracted data must never be treated as verified until the student confirms it.

#### Option B: Manual Entry

Students can manually enter:

- Semester SGPA.
- Subject names or codes.
- Subject credits.
- Subject grades.
- Grade points.
- Obtained marks, if available.

Students can choose between detailed subject-wise entry and direct semester SGPA entry.

If only SGPA is available, the system can still use it for appropriate cumulative calculations when the semester's total credits are known.

### Module 4: Current Semester Marks Entry

Students can enter their current semester assessment details.

For each subject, the system displays the relevant assessment components based on the selected regulation and subject type.

#### Theory Subjects

Possible assessment components:

- Internal assessment.
- Series examination 1.
- Series examination 2.
- Assignments.
- Attendance, if applicable.
- Expected university examination marks.

#### Practical Subjects

Possible assessment components:

- Internal practical assessment.
- Lab performance.
- Record and observation.
- Viva.
- External practical examination.

#### Other Subject Types

The platform should also accommodate:

- Integrated theory and laboratory courses.
- Project work.
- Seminar.
- Audit courses.
- Other curriculum-specific components.

The actual components and maximum marks must be configurable rather than assumed to be identical across all regulations.

### Module 5: SGPA Calculation

GradePath calculates SGPA based on the applicable KTU grading and credit rules.

General formula:

SGPA = Σ(Ci × GPi) / ΣCi

Where:

- Ci = Credit assigned to subject i.
- GPi = Grade point obtained in subject i.

The calculation engine must consider applicable exclusions and special course categories.

### Module 6: CGPA Calculation

CGPA represents cumulative academic performance across completed semesters.

General credit-weighted calculation:

CGPA = Σ(Ci × GPi) / ΣCi

The system should use the applicable regulation-specific CGPA formula, including its treatment of semester credits, repeated courses, audit courses and other exclusions.

If only semester SGPA values are available, CGPA should be calculated using the corresponding semester credit weights where permitted by the official rules.

### Module 7: Prediction Engine

The prediction engine is one of the primary features of GradePath.

It estimates academic outcomes using marks entered by students.

Workflow:

1. Retrieve current semester subjects and credits.
2. Retrieve the assessment scheme for each subject.
3. Calculate internal assessment totals.
4. Accept expected external examination marks.
5. Calculate expected final subject marks.
6. Map expected marks to the applicable grade.
7. Determine the corresponding grade point.
8. Calculate projected SGPA.
9. Combine projected performance with previous semester records.
10. Calculate projected CGPA.

The result is an estimated outcome based on user-provided marks, not an official university result.

### Module 8: Scenario-Based Prediction

Students can experiment with different examination scores.

Example:

A student enters:

- Internal marks: 27/40.
- Expected external marks: 45/60.

The system calculates the expected subject total and grade according to the selected assessment and grading scheme.

Students can change the expected marks and immediately compare possible outcomes.

Example scenarios:

- What if I score 35 in the university examination?
- What if I score 45?
- What if I score 55?
- What marks are required for an A grade?
- What marks are required for an S grade?
- What will my SGPA be if I improve my Mathematics grade?

The system recalculates the affected grades, SGPA and CGPA for each scenario.

### Module 9: Target CGPA Calculator

Students can set a target CGPA.

Example:

- Current CGPA: 8.45.
- Target CGPA: 9.00.
- Remaining semesters: 4.

GradePath calculates the required future academic performance using completed credits and remaining curriculum credits.

Features:

- Required average SGPA.
- Semester-wise target planning.
- Different possible SGPA combinations.
- Target achievement feasibility.
- Performance comparison.

### Module 10: Academic Analytics Dashboard

The dashboard provides a visual summary of student performance.

Dashboard components:

- Current CGPA.
- Latest semester SGPA.
- Predicted current semester SGPA.
- Predicted overall CGPA.
- Semester-wise SGPA graph.
- CGPA progression graph.
- Subject-wise grade distribution.
- Theory versus practical performance.
- Academic performance trends.
- Target CGPA progress.

## 7. Complete Student Workflow

### Step 1: Registration

The student creates an account using email authentication.

### Step 2: Academic Profile Setup

The student selects:

- University: KTU.
- Programme: B.Tech.
- Department: CSE, ECE, EEE, CE, ME, etc.
- Admission year.
- Regulation.
- Current semester.

### Step 3: Curriculum Loading

GradePath retrieves the corresponding curriculum.

The system automatically loads:

- Semester subjects.
- Subject codes.
- Subject credits.
- Subject categories.
- Assessment schemes.
- Applicable grading rules.

### Step 4: Previous Semester Data Entry

The student selects the preferred method:

- Upload previous university mark lists.
- Enter individual subject grades.
- Enter semester SGPA manually.

The student can add records for multiple completed semesters.

### Step 5: Academic Record Verification

The student reviews all uploaded or manually entered information.

The system validates:

- Subject mapping.
- Grade validity.
- Credit information.
- Semester information.
- Missing records.
- Duplicate entries.

### Step 6: Current Semester Setup

The student selects the current semester.

The curriculum is automatically loaded.

### Step 7: Internal and Series Marks Entry

The student enters the available assessment marks for each subject.

### Step 8: Practical Marks Entry

Practical subjects are evaluated using their applicable assessment schemes.

### Step 9: Expected External Marks Entry

The student enters expected university examination marks for each subject.

### Step 10: Academic Prediction

GradePath calculates:

- Expected subject marks.
- Expected subject grades.
- Expected grade points.
- Predicted SGPA.
- Predicted CGPA.

### Step 11: Scenario Analysis

The student changes expected marks to explore alternative results.

### Step 12: Dashboard and Progress Tracking

The student views semester-wise academic performance and overall CGPA progression.

### Step 13: Target CGPA Planning

The student sets an academic target and explores the performance required in upcoming semesters.

## 8. Admin Workflow

GradePath should include a separate administrator interface for academic configuration.

Admin capabilities:

1. Add and manage academic regulations.
2. Add departments and programmes.
3. Add semester structures.
4. Import or configure curriculum data.
5. Add subject codes and names.
6. Configure subject credits.
7. Configure theory and practical categories.
8. Define assessment schemes.
9. Define grade boundaries.
10. Define grade points.
11. Configure special course categories.
12. Validate academic calculation rules.
13. Publish approved academic configurations.

Every configuration should have a version and effective academic period.

Historical student results must retain their original applicable rules.

## 9. System Architecture

GradePath follows a modular full-stack architecture.

### Frontend Layer

Next.js provides:

- Landing page.
- Authentication pages.
- Student dashboard.
- Academic profile forms.
- Result entry forms.
- Marksheets upload interface.
- Prediction interface.
- Analytics dashboard.
- Admin dashboard.

### Backend Layer

Next.js API routes and server-side functions handle:

- Authentication and authorization.
- Student profile management.
- Curriculum retrieval.
- Marks validation.
- Academic record management.
- SGPA and CGPA calculations.
- Prediction scenarios.
- Document processing requests.

### Academic Calculation Engine

The calculation engine is independent of the UI.

Suggested components:

- grade-calculator.ts
- sgpa-calculator.ts
- cgpa-calculator.ts
- internal-calculator.ts
- practical-calculator.ts
- prediction-engine.ts
- target-cgpa.ts
- regulation-validator.ts

### Database Layer

Supabase PostgreSQL stores student profiles, academic configurations, semester records, marks, grades and prediction scenarios.

### Document Processing Layer

The document engine handles marksheet uploads, OCR extraction, subject mapping and student verification.

## 10. Database Design

Proposed database tables:

| Table | Description |
|---|---|
| profiles | Student profile information |
| universities | University information |
| programmes | Academic programmes |
| departments | Engineering departments |
| regulations | Academic regulations |
| semesters | Semester information |
| courses | Subject information |
| curriculum | Subject-to-semester mapping |
| assessment_schemes | Internal and external assessment rules |
| assessment_components | Individual assessment components |
| grade_scales | Grade boundaries and grade points |
| student_semesters | Student semester records |
| student_course_results | Subject-wise academic results |
| assessment_entries | Internal, series and practical marks |
| uploaded_documents | Uploaded marksheets and OCR status |
| prediction_scenarios | Saved prediction scenarios |

### Important Database Relationships

- One regulation can have multiple curriculum versions.
- One department can have multiple curricula.
- One curriculum contains multiple semester subjects.
- One subject can appear in multiple curricula.
- Each curriculum subject has an applicable assessment scheme.
- Each student can have multiple semester records.
- Each semester record can contain multiple subject results.
- Each subject result can contain multiple assessment entries.
- Each student can have multiple prediction scenarios.

Use foreign keys and appropriate uniqueness constraints to maintain academic data integrity.

## 11. Suggested Project Structure

```text
gradepath/
│
├── app/
│   ├── page.tsx
│   ├── login/
│   ├── register/
│   ├── dashboard/
│   ├── profile/
│   ├── academic-setup/
│   ├── results/
│   ├── semester/
│   ├── sgpa/
│   ├── cgpa/
│   ├── predictions/
│   └── admin/
│
├── components/
│   ├── dashboard/
│   ├── forms/
│   ├── charts/
│   ├── marks/
│   ├── results/
│   └── ui/
│
├── lib/
│   ├── supabase/
│   ├── academic-engine/
│   ├── validation/
│   └── utils/
│
├── services/
│   ├── student-service.ts
│   ├── curriculum-service.ts
│   ├── result-service.ts
│   └── prediction-service.ts
│
├── types/
│   ├── student.ts
│   ├── academic.ts
│   ├── curriculum.ts
│   └── prediction.ts
│
├── public/
│
└── README.md
```

## 12. Security and Data Privacy

The platform handles personal academic records and uploaded university documents.

Security measures:

- Supabase authentication.
- Role-based authorization.
- Row Level Security (RLS).
- Private file storage.
- Server-side marks validation.
- Secure document access.
- Input validation using Zod.
- Protection against unauthorized student record access.
- Admin-only academic configuration management.

Students must only be able to access and modify their own academic records.

Uploaded marksheets should not be publicly accessible.

## 13. Prediction Methodology

The initial version will use rule-based scenario prediction.

It will not require machine learning to calculate SGPA or CGPA.

The calculation engine will use:

- Internal assessment marks.
- Expected external examination marks.
- Subject credits.
- Assessment schemes.
- Grade boundaries.
- Previous semester performance.

A future version may introduce statistical prediction using historical academic performance.

Possible future improvements:

- Predicting likely examination performance from previous internal and series marks.
- Subject-wise performance trend analysis.
- Identifying subjects requiring more attention.
- Estimating likely SGPA ranges.
- Personalized academic improvement suggestions.

Any statistical prediction must be presented as an estimate with appropriate uncertainty, not as a guaranteed result.

## 14. Development Roadmap

### Phase 1 – Project Foundation
- Initialize Next.js project.
- Configure TypeScript and Tailwind CSS.
- Set up Supabase.
- Configure authentication.
- Design initial database schema.

### Phase 2 – Academic Configuration
- Add KTU regulations.
- Add departments.
- Add semester structures.
- Configure curriculum.
- Add subject credits.
- Configure grading and assessment schemes.

### Phase 3 – Student Management
- Registration and login.
- Student profile.
- Academic setup.
- Semester selection.

### Phase 4 – Previous Result Management
- Manual SGPA entry.
- Subject-wise grade entry.
- Semester record management.
- Marksheet upload interface.
- OCR integration and verification.

### Phase 5 – Calculation Engine
- Internal marks calculator.
- Practical marks calculator.
- Grade calculator.
- SGPA calculator.
- CGPA calculator.
- Regulation-specific validation.
- Unit testing.

### Phase 6 – Current Semester Prediction
- Subject-wise marks entry.
- Expected examination marks.
- Predicted grades.
- Predicted SGPA.
- Predicted CGPA.

### Phase 7 – Advanced Features
- Scenario-based prediction.
- Target CGPA calculator.
- Required marks calculator.
- Academic performance analytics.

### Phase 8 – Admin Panel
- Regulation management.
- Curriculum management.
- Subject management.
- Assessment configuration.
- Grade configuration.

### Phase 9 – Testing and Deployment
- Calculation validation against official examples.
- Database testing.
- Security testing.
- User interface testing.
- Production deployment.

## 15. Future Enhancements

- Support for additional universities.
- Mobile application.
- Advanced academic performance prediction.
- Automated curriculum import.
- More document formats for result extraction.
- Downloadable semester performance reports.
- Personalized study recommendations.
- Academic goal tracking.

## 16. Important Academic Accuracy Considerations

GradePath must not assume that every KTU regulation follows the same assessment and grading scheme.

Before enabling a regulation, its official academic rules must be verified.

The system should account for:

- Regulation-specific internal and external marks.
- Theory and practical differences.
- Subject-specific credits.
- Grade boundaries.
- Grade point mapping.
- Minimum passing requirements.
- Audit and non-credit courses.
- Repeated and supplementary examinations.
- Failed and pending subjects.
- Applicable CGPA rules.
- Rounding and display conventions.

All calculations should be tested against verified KTU academic examples before production release.

## 17. Project Vision

GradePath aims to become a comprehensive academic performance companion for engineering students.

It goes beyond calculating grades by helping students understand their academic progress, explore possible outcomes and plan their future performance.

**Calculate. Track. Predict. Improve.**

---

**GradePath – Know Your Progress. Plan Your Success.**
