"use client";

import { useState } from "react";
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
import LoginCard from "./auth/LoginCard";
import { useAppMode } from "@/lib/context/AppModeContext";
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

interface AppShellProps {
  onGoHome: () => void;
}

export default function AppShell({ onGoHome }: AppShellProps) {
  const [tab, setTab] = useState<AppTab>("dash");
  const { mode, user, authLoading } = useAppMode();

  const content: Record<AppTab, React.ReactNode> = {
    dash:      <Dashboard onTabChange={setTab} />,
    profile:   <AcademicProfile />,
    results:   <PreviousResults />,
    current:   <CurrentSemester />,
    sgpa:      <SGPACalculator />,
    plan:      <Planner />,
    scen:      <Scenarios />,
    analytics: <Analytics />,
    settings:  <Settings />,
  };

  // Determine the subtitle shown in the page header
  const headerSub = mode === "demo"
    ? "Demo Mode · Sample data only"
    : user
    ? `Real Mode · ${user.display_name ?? user.email ?? "Student"}`
    : "Real Mode";

  return (
    <div>
      {/* Mode indicator strip — full width, above the grid */}
      <ModeBanner />

      {/* Real mode + no user: show login instead of content */}
      {mode === "real" && !authLoading && !user ? (
        <LoginCard />
      ) : mode === "real" && authLoading ? (
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "60vh", color: "var(--mute)", fontSize: 14 }}>
          Checking session…
        </div>
      ) : (
        <div className="app-shell" style={{
          display: "grid", gridTemplateColumns: "240px 1fr",
          gap: 20, maxWidth: 1380, margin: "0 auto", padding: "16px 20px",
        }}>
          <Sidebar activeTab={tab} onTabChange={setTab} onGoHome={onGoHome} />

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

            {content[tab]}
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
      )}
    </div>
  );
}
