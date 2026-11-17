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
import type { AppTab } from "@/lib/types";

// Page title shown at top of main area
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

  return (
    <div className="app-shell" style={{
      display:"grid", gridTemplateColumns:"240px 1fr",
      gap:24, maxWidth:1360, margin:"0 auto", padding:22,
    }}>
      <Sidebar activeTab={tab} onTabChange={setTab} onGoHome={onGoHome} />

      <main style={{ minWidth:0, display:"flex", flexDirection:"column", gap:0 }}>
        {/* Page header */}
        <div style={{
          display:"flex", alignItems:"center", justifyContent:"space-between",
          marginBottom:18, paddingBottom:18, borderBottom:"1px solid rgba(230,224,245,.7)",
          flexWrap:"wrap", gap:10,
        }}>
          <h1 style={{
            fontFamily:"var(--font-manrope),sans-serif", fontWeight:800,
            fontSize:24, color:"var(--ink)", margin:0,
          }}>
            {PAGE_TITLES[tab]}
          </h1>
          <span style={{ fontSize:12, color:"var(--mute)" }}>
            GradePath · Demonstration data only
          </span>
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
  );
}
