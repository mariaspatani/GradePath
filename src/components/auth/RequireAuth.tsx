"use client";

/**
 * src/components/auth/RequireAuth.tsx
 *
 * Client-side guard for Real Mode routes. Must be rendered inside an
 * <AppModeProvider module={...} initialMode="real">.
 *
 * While the session is being resolved it shows a loader. If no user is present
 * it redirects to /login, preserving the current path in `?next=` so the user
 * is returned here after a successful sign in.
 */

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAppMode } from "@/lib/context/AppModeContext";
import { clearIntendedPath, saveIntendedPath } from "@/lib/navigation";

export default function RequireAuth({
  next,
  children,
}: {
  /** Path to return to after login, e.g. "/academic/real". */
  next: string;
  children: ReactNode;
}) {
  const { user, authLoading } = useAppMode();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !user) {
      saveIntendedPath(next);
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    } else if (!authLoading && user) {
      clearIntendedPath();
    }
  }, [authLoading, user, router, next]);

  if (authLoading || !user) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "60vh",
          color: "var(--mute)",
          fontSize: 14,
        }}
      >
        {authLoading ? "Checking session…" : "Redirecting to sign in…"}
      </div>
    );
  }

  return <>{children}</>;
}
