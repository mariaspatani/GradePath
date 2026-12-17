"use client";

/**
 * src/lib/context/AppModeContext.tsx
 *
 * Module-scoped application mode (demo / real) and the authenticated user.
 *
 * The URL route is the source of truth for the mode:
 *   /academic/demo   /academic/real   /career/demo   /career/real
 *
 * Each module route mounts its own <AppModeProvider>, so Academic and Career
 * hold independent demo/real state. `setMode` simply navigates to the matching
 * route for the current module; it never mutates shared global state.
 *
 * DEMO MODE
 *   - Pages render from sample data (demoData.ts / careerDemoData.ts).
 *   - No Supabase auth call is made.
 *
 * REAL MODE
 *   - The single Supabase session is observed here (getUser + onAuthStateChange).
 *   - Protected by <RequireAuth>, which redirects to /login when signed out.
 *   - On sign out the user is cleared and RequireAuth redirects to /login.
 */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/client";
import type { AppMode, AppModule, AppUser } from "@/lib/types";

interface AppModeContextValue {
  /** Current mode for the mounted module. */
  mode: AppMode;
  /** Which module this provider serves. */
  module: AppModule;
  /** Navigate to the demo/real route of this module. */
  setMode: (m: AppMode) => void;
  /** Authenticated user, or null in demo mode / when signed out. */
  user: AppUser | null;
  /** Whether the initial auth check is still running (real mode only). */
  authLoading: boolean;
  /** Sign the user out (stays in real mode; RequireAuth then shows login). */
  signOut: () => Promise<void>;
}

const AppModeContext = createContext<AppModeContextValue | null>(null);

/** Normalises a Supabase user into the lightweight AppUser shape. */
function toAppUser(u: User | null): AppUser | null {
  if (!u) return null;
  const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
  return {
    id: u.id,
    email: u.email ?? null,
    display_name:
      (meta.display_name as string | undefined) ??
      (meta.full_name as string | undefined) ??
      u.email ??
      null,
  };
}

export function AppModeProvider({
  module,
  initialMode,
  children,
}: {
  module: AppModule;
  initialMode: AppMode;
  children: ReactNode;
}) {
  const router = useRouter();
  // Mode is fixed by the route this provider was mounted for.
  const [mode] = useState<AppMode>(initialMode);
  const [user, setUser] = useState<AppUser | null>(null);
  const [authLoading, setAuthLoading] = useState(initialMode === "real");

  // Observe the Supabase session only in real mode (demo never touches auth).
  useEffect(() => {
    if (mode !== "real") return;

    let active = true;
    let subscription: { unsubscribe: () => void } | null = null;

    (async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase.auth.getUser();
        if (!active) return;
        setUser(toAppUser(data.user));
        setAuthLoading(false);

        const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
          setUser(toAppUser(session?.user ?? null));
        });
        subscription = sub.subscription;
      } catch {
        // Misconfiguration — stop the spinner so RequireAuth can respond.
        if (active) setAuthLoading(false);
      }
    })();

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [mode]);

  // Navigating to the route is what actually "switches" mode.
  const setMode = useCallback(
    (m: AppMode) => router.push(`/${module}/${m}`),
    [router, module]
  );

  const signOut = useCallback(async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    // onAuthStateChange clears the user; RequireAuth redirects to /login.
  }, []);

  return (
    <AppModeContext.Provider
      value={{ mode, module, setMode, user, authLoading, signOut }}
    >
      {children}
    </AppModeContext.Provider>
  );
}

export function useAppMode(): AppModeContextValue {
  const ctx = useContext(AppModeContext);
  if (!ctx) {
    throw new Error("useAppMode must be used inside <AppModeProvider>");
  }
  return ctx;
}
