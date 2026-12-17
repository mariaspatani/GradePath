"use client";

/**
 * src/components/app/ModeBanner.tsx
 *
 * Thin persistent banner that clearly identifies the current mode.
 * Demo mode: amber warning strip.
 * Real mode: green confirmation strip with user email.
 */

import { useAppMode } from "@/lib/context/AppModeContext";

export default function ModeBanner() {
  const { mode, user, signOut } = useAppMode();

  if (mode === "demo") {
    return (
      <div style={{
        background: "linear-gradient(90deg,#fef3c7,#fbebc8)",
        borderBottom: "1px solid #e3b25c44",
        padding: "7px 22px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        fontSize: 12,
        flexWrap: "wrap",
      }}>
        <span style={{ color: "#8a6118", fontWeight: 600, display: "flex", alignItems: "center", gap: 7 }}>
          <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
          </svg>
          Demo Mode — sample data only. No changes affect any real records.
        </span>
        <span style={{ color: "#8a6118", fontSize: 11 }}>
          Switch to Real Mode in Settings → Data Management.
        </span>
      </div>
    );
  }

  if (mode === "real" && user) {
    return (
      <div style={{
        background: "linear-gradient(90deg,#dcefe5,#f0faf4)",
        borderBottom: "1px solid #7faf9644",
        padding: "7px 22px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        fontSize: 12,
        flexWrap: "wrap",
      }}>
        <span style={{ color: "#3d7a5b", fontWeight: 600, display: "flex", alignItems: "center", gap: 7 }}>
          <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6L9 17l-5-5"/>
          </svg>
          Real Student Mode — {user.display_name ?? user.email}
        </span>
        <button
          onClick={signOut}
          style={{
            background: "none", border: "1px solid #7faf9688", borderRadius: 8,
            padding: "3px 10px", color: "#3d7a5b", cursor: "pointer",
            fontSize: 11, fontWeight: 600,
          }}
        >
          Sign out
        </button>
      </div>
    );
  }

  // Real mode, no user → RequireAuth is redirecting to /login; hide the banner.
  return null;
}
