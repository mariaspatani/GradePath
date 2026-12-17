"use client";

/**
 * src/components/app/AcademicApp.tsx
 *
 * Mounts the Academic module for a fixed mode ("demo" | "real").
 * Real mode is wrapped in <RequireAuth>, which redirects to /login when the
 * Supabase session is missing.
 */

import { AppModeProvider } from "@/lib/context/AppModeContext";
import RequireAuth from "@/components/auth/RequireAuth";
import AppShell from "./AppShell";
import type { AppMode } from "@/lib/types";

export default function AcademicApp({ mode }: { mode: AppMode }) {
  return (
    <AppModeProvider module="academic" initialMode={mode}>
      {mode === "real" ? (
        <RequireAuth next="/academic/real">
          <AppShell />
        </RequireAuth>
      ) : (
        <AppShell />
      )}
    </AppModeProvider>
  );
}
