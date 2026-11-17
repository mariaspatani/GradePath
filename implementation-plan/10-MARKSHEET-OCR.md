# 10 -- Marksheet Upload and OCR Workflow

## 1. Objective

Allow students to upload university result documents and extract
candidate academic information to reduce manual entry.

OCR is a convenience feature. It must not be treated as authoritative
and must never save extracted values as verified without student review.

## 2. Supported input

Initial planned formats: - PDF. - JPEG/JPG. - PNG.

Set configurable limits for file size and page count. Validate MIME type
and file signature; do not trust filename extensions alone.

## 3. Processing workflow

``` mermaid
flowchart TD
    A[Student Selects Semester] --> B[Upload Document]
    B --> C[Validate File]
    C --> D[Store in Private Bucket]
    D --> E[Create Processing Job]
    E --> F[OCR / Text Extraction]
    F --> G[Parse Candidate Fields]
    G --> H[Match Subjects to Curriculum]
    H --> I[Show Confidence and Unmatched Fields]
    I --> J[Student Reviews and Corrects]
    J --> K[Student Confirms]
    K --> L[Save Academic Records]
```

## 4. Candidate fields

Potential extracted fields: - Student name or identifier, only if
needed. - Semester. - Examination/session. - Course code. - Course
title. - Grade. - Grade point, if shown. - Credits, if shown. -
SGPA/CGPA, if shown. - Result status.

Avoid collecting unnecessary personal identifiers. Extract only fields
required for the academic record.

## 5. Subject matching

Use a matching sequence: 1. Exact course code within selected
curriculum. 2. Normalized course title. 3. Candidate similarity matching
for review only.

Never auto-confirm a fuzzy match. Display unmatched or ambiguous
subjects for student correction.

## 6. Confidence and review

For each extracted field: - Store raw candidate text. - Store normalized
candidate value. - Store confidence if the OCR service provides it. -
Show a review state. - Allow correction. - Record student confirmation
timestamp.

A low-confidence value should be visibly flagged.

## 7. Security

-   Store files in a private bucket.
-   Validate file type and size.
-   Use short-lived signed URLs.
-   Limit access to the owner and authorized processing service.
-   Do not include marksheet content in application logs.
-   Apply malware scanning where available.
-   Define deletion and retention rules.

## 8. Failure handling

Support: - Unsupported format. - Corrupt document. - Password-protected
PDF. - Low-quality scan. - OCR service timeout. - No recognized
result. - Ambiguous course mapping.

In every failure case, offer manual entry as an alternative.

## 9. MVP sequencing

Build manual entry and the academic data model first. Add OCR only after
the student result workflow and curriculum mapping are stable.
