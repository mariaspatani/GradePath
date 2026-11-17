# 13 -- Deployment and Environments

## 1. Environments

Maintain separate environments: - Local development. -
Staging/testing. - Production.

Use separate Supabase projects or clearly isolated databases and storage
for staging and production.

## 2. Required services

-   GitHub repository.
-   Vercel project.
-   Supabase project.
-   Optional OCR provider/service when that phase begins.
-   Error monitoring and operational logging.

## 3. Environment variables

Example names only:

``` env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Rules: - Public variables may be exposed only when intended. -
Service-role key is server-only and must never use a `NEXT_PUBLIC_`
prefix. - Keep secrets in deployment secret management. - Do not commit
`.env` files. - Provide `.env.example` with blank placeholders.

## 4. Database migrations

-   Store schema changes as version-controlled migrations.
-   Review migrations before applying.
-   Apply to staging first.
-   Test RLS policies.
-   Back up production before risky migrations.
-   Avoid manual production-only schema changes.

## 5. Deployment workflow

1.  Developer creates feature branch.
2.  Run lint, type checks and tests.
3.  Open pull request.
4.  Review code and academic rule changes.
5.  Deploy preview/staging.
6.  Run integration and reference tests.
7.  Approve release.
8.  Deploy production.
9.  Verify authentication, database and calculation health.

## 6. Production checklist

-   [ ] Environment variables configured.
-   [ ] Database migrations applied.
-   [ ] RLS enabled and tested.
-   [ ] Storage bucket private.
-   [ ] Authentication redirect URLs configured.
-   [ ] Admin access restricted.
-   [ ] Calculation reference suite passed.
-   [ ] Error monitoring enabled.
-   [ ] Backup and restore process tested.
-   [ ] Privacy policy and terms available.
-   [ ] Supported regulations clearly listed.
-   [ ] Prediction disclaimer visible.

## 7. Rollback

Document: - Previous stable deployment. - Database migration rollback or
forward-fix plan. - Configuration version rollback. - Incident owner and
communication process.

Never roll back database changes blindly if student records have been
written using the new schema.
