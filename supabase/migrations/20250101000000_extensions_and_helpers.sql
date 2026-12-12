-- =============================================================================
-- Migration 001 · Extensions and shared helper functions
-- =============================================================================
-- Applies to: Supabase-hosted PostgreSQL (pgcrypto available by default)
-- Run order: FIRST — all other migrations depend on set_updated_at()
-- =============================================================================

-- UUID generation (idempotent; already present on Supabase)
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- set_updated_at()
-- Shared trigger function that stamps updated_at = now() on every row change.
-- Used by every table that has an updated_at column.
-- security definer + fixed search_path prevents search-path hijacking.
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
  returns trigger
  language plpgsql
  security definer
  set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

comment on function public.set_updated_at() is
  'Stamps updated_at = now() before every UPDATE. Attached as a trigger on
   every table that carries an updated_at column.';
