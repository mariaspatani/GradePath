"use client";

/**
 * src/lib/context/AcademicDataContext.tsx
 *
 * Provides the mode-aware Academic view model to every Academic page.
 *
 *  - Demo mode: the view is the static sample dataset (buildDemoAcademicData).
 *    No Supabase call is ever made.
 *  - Real mode: the view is fetched from the authenticated student's records
 *    via the shared data-access layer. It starts empty (loading) so demo values
 *    can never flash during load, and it is cleared on sign-out / user switch.
 *
 * Must be rendered inside an <AppModeProvider> (Academic module).
 */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { useAppMode } from "@/lib/context/AppModeContext";
import {
  buildDemoAcademicData,
  emptyAcademicData,
  fetchRealAcademicData,
  type AcademicData,
} from "@/lib/academicView";

interface AcademicDataValue extends AcademicData {
  /** Re-fetch real data (no-op in demo mode). */
  reload: () => void;
}

const AcademicDataContext = createContext<AcademicDataValue | null>(null);

export function AcademicDataProvider({ children }: { children: ReactNode }) {
  const { mode, user } = useAppMode();
  const userId = user?.id ?? null;
  const userName = user?.display_name ?? null;

  const [data, setData] = useState<AcademicData>(() =>
    mode === "demo" ? buildDemoAcademicData() : emptyAcademicData(true)
  );
  const [reloadToken, setReloadToken] = useState(0);
  const reload = useCallback(() => setReloadToken((t) => t + 1), []);

  useEffect(() => {
    // Demo data is static — never fetch, never touch Supabase.
    if (mode !== "real") return;

    let active = true;
    const run = async () => {
      if (!userId) {
        if (active) setData(emptyAcademicData(false));
        return;
      }
      // Clear any previous student's data before loading the new one.
      if (active) setData(emptyAcademicData(true, userName));
      const result = await fetchRealAcademicData(userName);
      if (active) setData(result);
    };

    // Defer to a microtask so the effect body does not cascade synchronous
    // renders (react-hooks/set-state-in-effect).
    Promise.resolve().then(run);
    return () => {
      active = false;
    };
  }, [mode, userId, userName, reloadToken]);

  return (
    <AcademicDataContext.Provider value={{ ...data, reload }}>
      {children}
    </AcademicDataContext.Provider>
  );
}

export function useAcademicData(): AcademicDataValue {
  const ctx = useContext(AcademicDataContext);
  if (!ctx) {
    throw new Error("useAcademicData must be used inside <AcademicDataProvider>");
  }
  return ctx;
}
