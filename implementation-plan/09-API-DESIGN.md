# 09 -- API Design

## 1. General conventions

Use Next.js Route Handlers or Server Actions. The following endpoints
are proposed contracts; implement only those needed by the chosen
application structure.

-   JSON request/response.
-   Authenticated routes require a valid session.
-   Server-side authorization on every student-owned resource.
-   Zod validation for request payloads.
-   Consistent error structure.
-   Never expose Supabase service-role credentials to the browser.

## 2. Suggested endpoints

### Profile and academic setup

  ----------------------------------------------------------------------------------------------------------
  Method                  Endpoint                         Purpose
  ----------------------- -------------------------------- -------------------------------------------------
  GET                     `/api/profile`                   Get current profile

  PATCH                   `/api/profile`                   Update profile

  GET                     `/api/academic-config/options`   Get published
                                                           universities/programmes/departments/regulations

  PUT                     `/api/profile/academic-setup`    Save academic profile
  ----------------------------------------------------------------------------------------------------------

### Curriculum

  -----------------------------------------------------------------------------------------
  Method                  Endpoint                                  Purpose
  ----------------------- ----------------------------------------- -----------------------
  GET                     `/api/curriculum/semesters/:semesterId`   Get curriculum subjects

  GET                     `/api/curriculum/courses/:courseId`       Get course details and
                                                                    assessment scheme
  -----------------------------------------------------------------------------------------

### Semester records

  Method   Endpoint                       Purpose
  -------- ------------------------------ --------------------------
  GET      `/api/semesters`               List student's semesters
  POST     `/api/semesters`               Create semester record
  GET      `/api/semesters/:id/results`   Get subject results
  POST     `/api/semesters/:id/results`   Add subject result
  PATCH    `/api/results/:resultId`       Update permitted result

### Assessment entries

  Method   Endpoint                               Purpose
  -------- -------------------------------------- -------------------------
  GET      `/api/results/:resultId/assessments`   Get assessment entries
  PUT      `/api/results/:resultId/assessments`   Save assessment entries

### Calculations and predictions

  Method   Endpoint                           Purpose
  -------- ---------------------------------- ---------------------
  POST     `/api/calculations/sgpa`           Calculate SGPA
  POST     `/api/calculations/cgpa`           Calculate CGPA
  POST     `/api/predictions`                 Run a prediction
  GET      `/api/predictions`                 List own scenarios
  POST     `/api/predictions/scenarios`       Save scenario
  PATCH    `/api/predictions/scenarios/:id`   Update own scenario
  DELETE   `/api/predictions/scenarios/:id`   Delete own scenario

### Documents

  Method   Endpoint                       Purpose
  -------- ------------------------------ --------------------------------------
  POST     `/api/documents/upload-url`    Create authorized upload flow
  POST     `/api/documents/:id/process`   Request OCR processing
  GET      `/api/documents/:id`           Get processing status and candidates
  POST     `/api/documents/:id/confirm`   Confirm reviewed extraction

### Admin

Admin endpoints should be separated and protected by explicit role
checks: - Create/edit draft regulation. - Manage curriculum. - Manage
courses and credits. - Manage assessment schemes. - Manage grade
scales. - Validate and publish configuration.

## 3. Response shape

Example success response:

``` json
{
  "data": {},
  "meta": {
    "requestId": "server-generated-id"
  }
}
```

Example error response:

``` json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more values are invalid.",
    "fields": {
      "marks": "Marks cannot exceed the configured maximum."
    }
  },
  "meta": {
    "requestId": "server-generated-id"
  }
}
```

## 4. Authorization rules

-   Student endpoints operate on the authenticated user's records.
-   Never trust a client-supplied profile ID as proof of ownership.
-   Admin operations require an authorized admin role checked
    server-side.
-   Published academic configuration is readable by eligible users.
-   Draft configuration is visible only to authorized administrators.

## 5. Calculation API requirements

A calculation request should identify the semester/scenario and
configuration. The server should retrieve trusted curriculum and rules
from the database rather than trusting client-supplied credits or grade
boundaries.

Return: - Result status. - Per-course breakdown. - SGPA/CGPA where
calculable. - Warnings. - Configuration version. - Calculation
timestamp.
