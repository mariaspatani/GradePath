"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "./Sidebar";
import Dashboard from "./dashboard/Dashboard";
import Planner from "./planner/Planner";
import Scenarios from "./scenarios/Scenarios";
import AcademicProfile from "./pages/AcademicProfile";
import PreviousResults from "./pages/PreviousResults";
import CurrentSemester from "./pages/CurrentSemester";
import SGPACalculator from "./pages/SGPACalculator";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import ModeBanner from "./ModeBanner";
import { useAppMode } from "@/lib/context/AppModeContext";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import type { AppTab } from "@/lib/types";

const PAGE_TITLES: Record<AppTab, string> = {
  dash:      "Dashboard",
  profile:   "Academic Profile",
  results:   "Previous Results",
  current:   "Current Semester",
  sgpa:      "SGPA Calculator",
  plan:      "CGPA Planner",
  scen:      "Prediction Scenarios",
  analytics: "Analytics",
  settings:  "Settings",
};

export default function AppShell() {
  const router = useRouter();
  const [tab, setTab] = useState<AppTab>("dash");
  const { mode, user } = useAppMode();
  const { loading, error, reload } = useAcademicData();

  useEffect(() => {
    document.title = `GradePath | ${PAGE_TITLES[tab]}`;
  }, [tab]);

  const content: Record<AppTab, React.ReactNode> = {
    dash:      <Dashboard onTabChange={setTab} />,
    profile:   <AcademicProfile />,
    results:   <PreviousResults onGoProfile={() => setTab("profile")} />,
    current:   <CurrentSemester onGoProfile={() => setTab("profile")} />,
    sgpa:      <SGPACalculator />,
    plan:      <Planner />,
    scen:      <Scenarios />,
    analytics: <Analytics />,
    settings:  <Settings />,
  };

  // Redirecting to /login happens in <RequireAuth>; here we only show the
  // real-mode loading / error states so demo values can never flash.
  const isReal = mode === "real";
  const showLoading = isReal && loading;
  const showError = isReal && !loading && !!error;

  // Subtitle shown in the page header chip
  const headerSub = mode === "demo"
    ? "Demo Mode · Sample data only"
    : user
    ? `Real Mode · ${user.display_name ?? user.email ?? "Student"}`
    : "Real Mode";

  return (
    <div>
      {/* Mode indicator strip — full width, above the grid */}
      <ModeBanner />

      <div className="app-shell" style={{
        display: "grid", gridTemplateColumns: "240px 1fr",
        gap: 20, maxWidth: 1380, margin: "0 auto", padding: "16px 20px",
      }}>
        <Sidebar activeTab={tab} onTabChange={setTab} onGoHome={() => router.push("/modules")} />

        <main style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 0 }}>
          {/* Page header */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            marginBottom: 22, paddingBottom: 18,
            borderBottom: "1px solid rgba(230,224,245,.5)",
            flexWrap: "wrap", gap: 10,
          }}>
            <div>
              <h1 style={{
                fontFamily: "var(--font-manrope),sans-serif",
                fontWeight: 800, fontSize: 22, color: "var(--ink)", margin: 0,
                letterSpacing: "-.03em",
              }}>
                {PAGE_TITLES[tab]}
              </h1>
            </div>
            <div style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "5px 12px", borderRadius: 99,
              background: mode === "demo"
                ? "linear-gradient(135deg,#fef3c7,#fde68a)"
                : "linear-gradient(135deg,#d1fae5,#a7f3d0)",
              fontSize: 11, fontWeight: 700,
              color: mode === "demo" ? "#92400e" : "#065f46",
              boxShadow: "0 1px 4px rgba(0,0,0,.06)",
            }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: mode === "demo" ? "#F59E0B" : "#10B981", display: "block" }} />
              {headerSub}
            </div>
          </div>

          {showLoading ? (
            <div style={{ display: "grid", placeItems: "center", minHeight: 320, color: "var(--mute)", fontSize: 14 }}>
              Loading your academic records…
            </div>
          ) : showError ? (
            <div style={{
              padding: "22px 24px", borderRadius: 20,
              background: "#fde8e8", border: "1px solid rgba(192,57,43,.25)",
              color: "#c0392b", fontSize: 14, display: "grid", gap: 12,
            }}>
              <div style={{ fontWeight: 700 }}>Could not load your academic records</div>
              <div style={{ fontSize: 13, color: "#8a3b31" }}>{error}</div>
              <button
                onClick={reload}
                className="btn"
                style={{ justifySelf: "start", padding: "9px 18px", fontSize: 13 }}
              >
                Retry
              </button>
            </div>
          ) : (
            content[tab]
          )}
        </main>

        <style>{`
          @media (max-width: 900px) {
            .app-shell {
              grid-template-columns: 1fr !important;
              padding: 14px 14px 100px !important;
            }
          }
        `}</style>
      </div>
    </div>
  );
}
