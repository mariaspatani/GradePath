"use client";

/**
 * src/lib/context/AppModeContext.tsx
 *
 * Provides the app-wide mode (demo / real) and the current authenticated user.
 *
 * DEMO MODE:
 *   - All pages render from demoData.ts.
 *   - No Supabase auth required.
 *   - No real database records are read or written (except marksheet uploads,
 *     which silently require auth and show a sign-in prompt when absent).
 *
 * REAL MODE:
 *   - Supabase auth is required.
 *   - If not authenticated, LoginCard is shown instead of app content.
 *   - Pages read from real DB (Phase 2 — placeholders return demo data today
 *     until real DB queries are implemented per page).
 *   - On logout, user is set to null; LoginCard is shown again.
 *   - Cached demo data is never shown as a fallback for real-mode failures.
 *
 * Mode is persisted in localStorage under "gradepath_mode".
 * On SSR the initial mode defaults to "demo" and is hydrated client-side.
 */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { createClient } from "@/utils/supabase/client";
import type { AppMode, AppUser } from "@/lib/types";

// ─── Context shape ────────────────────────────────────────────────────────────

interface AppModeContextValue {
  /** Current application mode */
  mode: AppMode;

  /** Switch mode. If switching to "real" with no session, sets mode and
   *  lets AppShell show the LoginCard — does NOT auto-redirect. */
  setMode: (m: AppMode) => void;

  /** Authenticated user, or null in demo mode / when not signed in. */
  user: AppUser | null;

  /** Whether an auth check is in progress on mount. */
  authLoading: boolean;

  /** Sign the current user out and return to demo mode. */
  signOut: () => Promise<void>;
}

const AppModeContext = createContext<AppModeContextValue | null>(null);

const LS_KEY = "gradepath_mode";

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AppModeProvider({ children }: { children: ReactNode }) {
  // Default to "demo" for SSR — hydrated from localStorage on mount
  const [mode, _setMode] = useState<AppMode>("demo");
  const [user, setUser] = useState<AppUser | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // ── Read persisted mode from localStorage after mount ──────────────────────
  useEffect(() => {
    const stored = localStorage.getItem(LS_KEY) as AppMode | null;
    if (stored === "real") {
      _setMode("real");
    }
  }, []);

  // ── Watch Supabase auth state ──────────────────────────────────────────────
  // Only active when mode === "real". In demo mode we never call Supabase auth.
  useEffect(() => {
    if (mode !== "real") {
      setUser(null);
      setAuthLoading(false);
      return;
    }

    setAuthLoading(true);
    const supabase = createClient();

    // Initial session check
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUser({
          id: data.user.id,
          email: data.user.email ?? null,
          display_name:
            (data.user.user_metadata?.display_name as string | undefined) ??
            (data.user.user_metadata?.full_name as string | undefined) ??
            data.user.email ??
            null,
        });
      } else {
        setUser(null);
      }
      setAuthLoading(false);
    });

    // Subscribe to auth changes (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email ?? null,
            display_name:
              (session.user.user_metadata?.display_name as string | undefined) ??
              (session.user.user_metadata?.full_name as string | undefined) ??
              session.user.email ??
              null,
          });
        } else {
          // Logged out — clear user; AppShell will show LoginCard
          setUser(null);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [mode]);

  // ── setMode: persist and update ────────────────────────────────────────────
  const setMode = useCallback((m: AppMode) => {
    localStorage.setItem(LS_KEY, m);
    _setMode(m);
    // Switching to demo: immediately clear user (no Supabase call needed)
    if (m === "demo") {
      setUser(null);
    }
  }, []);

  // ── signOut ────────────────────────────────────────────────────────────────
  const signOut = useCallback(async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    // onAuthStateChange fires → sets user to null
    // Keep mode as "real" so the LoginCard is shown — user chose real mode
  }, []);

  return (
    <AppModeContext.Provider value={{ mode, setMode, user, authLoading, signOut }}>
      {children}
    </AppModeContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAppMode(): AppModeContextValue {
  const ctx = useContext(AppModeContext);
  if (!ctx) {
    throw new Error("useAppMode must be used inside <AppModeProvider>");
  }
  return ctx;
}
