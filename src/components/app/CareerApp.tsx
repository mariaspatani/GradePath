"use client";

/**
 * src/components/app/CareerApp.tsx
 *
 * Mounts the Career module for a fixed mode ("demo" | "real").
 * Real mode is wrapped in <RequireAuth>, which redirects to /login when the
 * Supabase session is missing.
 */

import { AppModeProvider } from "@/lib/context/AppModeContext";
import RequireAuth from "@/components/auth/RequireAuth";
import CareerShell from "./CareerShell";
import type { AppMode } from "@/lib/types";

export default function CareerApp({ mode }: { mode: AppMode }) {
  return (
    <AppModeProvider module="career" initialMode={mode}>
      {mode === "real" ? (
        <RequireAuth next="/career/real">
          <CareerShell />
        </RequireAuth>
      ) : (
        <CareerShell />
      )}
    </AppModeProvider>
  );
}
