# GradePath – Academic & Career Intelligence Platform

> A full-stack Next.js and Supabase platform for engineering students to track verified academic records, predict SGPA/CGPA, plan target grades, and analyse resumes with AI.

---

## 1. Overview

GradePath combines two independent, theme-separated modules behind a unified landing page and module selector:

1. **Academic Intelligence** *(Violet / Indigo)* — Semester-wise verified result tracking, marksheet upload and OCR extraction, dynamic current-semester internal marks entry, expected external marks prediction, live SGPA/CGPA calculation, Target CGPA planning, what-if scenarios, and analytics.
2. **Career Intelligence** *(Teal / Emerald)* — Private resume storage, PDF/DOCX/TXT text extraction (with Gemini OCR fallback for scanned PDFs), AI-powered resume analysis (Google Gemini primary + Groq fallback), skills assessment, personalized improvement suggestions, and analysis history.

Both modules support **Demo Mode** (sample data, zero database writes) and **Real Mode** (authenticated Supabase session with strict Row Level Security).

---

## 2. Features

### Academic Intelligence
- **Student Authentication & Profile**: Email/password registration and sign-in, forgot/reset password, and academic setup (University, College, Programme, Department, Regulation, Curriculum, Admission Year, Current Semester, Total Credits, Target CGPA).
- **Previous Semester Results**: Automatically scopes to verified semesters preceding the student's configured `current_semester`.
- **Marksheet Upload & Extraction**: Drag-and-drop upload (`PDF`, `PNG`, `JPG`, `JPEG`, `WebP`) to the private `marksheets` Storage bucket, Gemini-powered extraction into an editable review table, and explicit confirmation before saving to `semester_results` and `course_results`.
- **Current Semester Internal Marks**: Dynamic subject list loaded from the student's curriculum/records, multi-category internal marksheet extraction (`Sessional Exams` Series 1 & 2, `Module Test`, `Assignments`, `Tutorials`, `Seminars`, `Self Study`, `Class Projects`, `Projects`, `Internal Marks`, `Lab Evaluation`, `Lab Internal Test`), and editable review before saving.
- **SGPA & CGPA Prediction**: Dynamic external maximum (`External Max = 100 - Internal Max`), expected external marks input with validation, live predicted SGPA (`Σ(Credit × Grade Point) / Σ(Credits)`), projected CGPA, what-if external scenarios, and a **Required External Marks Calculator** for any target grade.
- **Save Prediction & History**: Save/update current-semester predictions into `scenarios` (labelled as estimates) and restore saved expected marks without modifying verified results.
- **Target CGPA Planner**: Computes required average SGPA, subject-wise required grades and external marks, feasibility checks, nearest achievable CGPA, and mathematically derived study recommendations.

### Career Intelligence
- **Resume Upload & Extraction**: Supports `PDF` (`pdfjs-dist`), `DOCX` (`mammoth`), and `TXT`/`MD` files up to 5 MB, plus pasted text and Gemini OCR fallback for scanned PDFs. Files are stored in the private `resumes` Storage bucket.
- **AI-Powered Resume Analysis**: Structured JSON evaluation via Google Gemini (`gemini-2.5-flash`) with automatic fallback to Groq (`llama-3.3-70b-versatile`), extracting contact info, summary, education, experience, projects, certifications, technical/tool/soft skills, missing skills, strengths, weaknesses, and prioritized suggestions.
- **Skills Assessment**: Categorized skill breakdown, user-entered custom skills, confidence ratings, skill gaps, and saved assessment history.
- **Improvement Suggestions & History**: Prioritized action items and score trend tracking across saved analyses.

---

## 3. Technology Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, Server Actions) |
| UI & Language | React 19, TypeScript 5, Tailwind CSS v4, `lucide-react` |
| Auth, Database & Storage | Supabase (`@supabase/ssr`, `@supabase/supabase-js`, PostgreSQL with RLS, Private Storage) |
| AI Providers | Google Gemini (`@google/genai` – `gemini-2.5-flash`), Groq (`groq-sdk` – `llama-3.3-70b-versatile`) |
| Document Parsing | `pdfjs-dist` (PDF text), `mammoth` (DOCX text), Gemini Vision/PDF OCR |
| Deployment | Vercel + Supabase |

---

## 4. Project Structure

```text
src/
├── app/
│   ├── page.tsx                  # Landing page
│   ├── modules/page.tsx          # Module & Demo/Real selector
│   ├── login/, signup/           # Authentication pages
│   ├── forgot-password/, reset-password/
│   ├── auth/callback/route.ts    # PKCE & OTP callback handler
│   ├── academic/demo/, academic/real/
│   └── career/demo/, career/real/
├── components/
│   ├── app/
│   │   ├── AppShell.tsx          # Academic shell & navigation
│   │   ├── CareerShell.tsx       # Career shell & navigation
│   │   ├── dashboard/            # WelcomeBanner (local-time greeting), MetricCards, charts
│   │   ├── pages/                # AcademicProfile, PreviousResults, MarksheetUploads,
│   │   │                         # CurrentSemester, SGPACalculator, Analytics, Settings
│   │   ├── planner/Planner.tsx   # Target CGPA Planner & recommendations
│   │   └── career/               # CareerDashboard, ResumeAnalyser, SkillsAssessment,
│   │                             # ImprovementSuggestions, CareerHistory
│   ├── auth/                     # AuthForm, RequireAuth, ResetPasswordForm
│   ├── landing/                  # LandingPage, ModuleSelect
│   └── ui/                       # Logo, Card, RingChart, ProgressBar, EmptyState, etc.
├── lib/
│   ├── ai/                       # provider.ts (Gemini/Groq), resumeAi.ts, ocr.ts
│   ├── actions/                  # uploadActions.ts, marksheetActions.ts,
│   │                             # academicActions.ts, careerActions.ts
│   ├── context/                  # AppModeContext, AcademicDataContext, CareerContext
│   ├── data/                     # RLS-scoped Supabase data-access layer
│   ├── academicPrediction.ts     # Subject evaluation, SGPA/CGPA & Target CGPA math
│   ├── academicView.ts           # Mode-aware Academic view model
│   ├── careerAnalysis.ts         # Deterministic rule-based analyser (Demo Mode)
│   ├── resumeExtract.ts          # Client-side PDF/DOCX/TXT extraction
│   └── navigation.ts             # Validated post-auth return-path helpers
└── utils/supabase/               # client.ts, server.ts, middleware.ts, admin.ts
supabase/
└── migrations/                   # SQL schema, RLS policies, triggers, and buckets
```

---

## 5. Environment Variables

Create a `.env.local` file in the project root (see `.env.example`):

```env
# Supabase (Client & Server)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
SUPABASE_JWKS_URL=

# AI Providers (Server-side only — never prefix with NEXT_PUBLIC_)
GEMINI_API_KEY=
GROQ_API_KEY=
AI_PRIMARY_PROVIDER=gemini
```

> **Security**: Never expose `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, or `GROQ_API_KEY` with `NEXT_PUBLIC_`, and never commit `.env.local` to version control.

---

## 6. Database Setup (Supabase)

Apply the migrations in `supabase/migrations/` in chronological order using the Supabase CLI (`supabase db push`) or the Supabase SQL Editor:

1. `20250101000000_extensions_and_helpers.sql` — Extensions and `set_updated_at()` helper.
2. `20250101000001_academic_reference_tables.sql` — Universities, programmes, departments, regulations, curricula, semesters, courses.
3. `20250101000002_assessment_and_grading_tables.sql` — Assessment schemes/components, grading schemes, grade points, rule sets.
4. `20250101000003_student_data_tables.sql` — `profiles`, `student_academic_profiles`, `semester_results`, `course_results`, `current_marks`, `scenarios`, `uploads`, `activity_log`.
5. `20250101000004_indexes.sql` — Performance indexes.
6. `20250101000005_rls_policies.sql` — Strict owner-scoped RLS policies.
7. `20250101000006_auth_trigger_and_seed.sql` — `on_auth_user_created` profile trigger, semester ordinals 1–8, and KTU university stub.
8. `20250102000000_career_tables_and_storage.sql` — `resumes`, `resume_analyses`, `career_history`, `skills_assessments`, RLS policies, and the private `resumes` Storage bucket.
9. `20250102000001_academic_profile_extensions.sql` — Custom academic setup fields and `target_cgpa` on `student_academic_profiles`.

> **Note on Reference Data**: Migration `20250101000006` seeds only semester ordinals (`1–8`) and the KTU university name stub. University-specific programmes, curricula, courses, assessment schemes, and grade boundaries are **not** pre-seeded; students can configure their own programme/scheme details or admins can publish verified reference records.

Ensure the private `marksheets` Storage bucket also exists in Supabase Storage for Academic marksheet uploads.

---

## 7. Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure .env.local using .env.example as a template

# 3. Start the development server
npm run dev
```

Open `http://localhost:3000`.

### Build & Quality Checks

```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## 8. Deployment (Vercel + Supabase)

1. **Supabase Auth**:
   - In **Authentication → URL Configuration**, add your production URL and `https://<your-domain>/auth/callback` to Redirect URLs.
   - To allow immediate sign-in after signup without email confirmation, disable **Confirm email** under **Authentication → Providers → Email**.
2. **Vercel**:
   - Import the GitHub repository into Vercel.
   - Add all environment variables from Section 5 in **Project Settings → Environment Variables** (Production & Preview).
   - Deploy.
