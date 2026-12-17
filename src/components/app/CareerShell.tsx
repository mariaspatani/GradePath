"use client";

import { useState } from "react";
import CareerSidebar from "./career/CareerSidebar";
import CareerDashboard from "./career/CareerDashboard";
import ResumeAnalyser from "./career/ResumeAnalyser";
import SkillsAssessment from "./career/SkillsAssessment";
import ImprovementSuggestions from "./career/ImprovementSuggestions";
import CareerHistory from "./career/CareerHistory";
import CareerRealNotice from "./career/CareerRealNotice";
import ModeBanner from "./ModeBanner";
import { useAppMode } from "@/lib/context/AppModeContext";
import { CareerProvider } from "@/lib/context/CareerContext";
import type { CareerTab } from "@/lib/types";

const PAGE_TITLES: Record<CareerTab, string> = {
  dash:    "Career Dashboard",
  resume:  "Resume Analyser",
  skills:  "Skills Assessment",
  improve: "Improvement Suggestions",
  history: "Analysis History",
};

export default function CareerShell() {
  const [tab, setTab] = useState<CareerTab>("dash");
  const { mode, user } = useAppMode();

  const headerSub = mode === "demo"
    ? "Demo Mode · Sample data only"
    : user
    ? `Real Mode · ${user.display_name ?? user.email ?? "Student"}`
    : "Real Mode";

  // In real mode the career backend is not configured yet → report requirements
  // instead of showing demo data as if it were real.
  const content: Record<CareerTab, React.ReactNode> = mode === "real"
    ? {
        dash: <CareerRealNotice />, resume: <CareerRealNotice />, skills: <CareerRealNotice />,
        improve: <CareerRealNotice />, history: <CareerRealNotice />,
      }
    : {
        dash:    <CareerDashboard onTabChange={setTab} />,
        resume:  <ResumeAnalyser />,
        skills:  <SkillsAssessment />,
        improve: <ImprovementSuggestions />,
        history: <CareerHistory />,
      };

  return (
    <div>
      <ModeBanner />

      <div className="career-shell" style={{
        display: "grid", gridTemplateColumns: "240px 1fr",
        gap: 20, maxWidth: 1380, margin: "0 auto", padding: "16px 20px",
      }}>
        <CareerSidebar activeTab={tab} onTabChange={setTab} />

        <main style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 0 }}>
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            marginBottom: 22, paddingBottom: 18,
            borderBottom: "1px solid rgba(230,224,245,.5)", flexWrap: "wrap", gap: 10,
          }}>
            <h1 style={{
              fontFamily: "var(--font-manrope),sans-serif",
              fontWeight: 800, fontSize: 22, color: "var(--ink)", margin: 0, letterSpacing: "-.03em",
            }}>
              {PAGE_TITLES[tab]}
            </h1>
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

          {mode === "demo" ? <CareerProvider>{content[tab]}</CareerProvider> : content[tab]}
        </main>

        <style>{`
          @media (max-width: 900px) {
            .career-shell {
              grid-template-columns: 1fr !important;
              padding: 14px 14px 100px !important;
            }
          }
        `}</style>
      </div>
    </div>
  );
}
