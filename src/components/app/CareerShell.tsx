"use client";

import { useEffect, useState } from "react";
import CareerSidebar from "./career/CareerSidebar";
import CareerDashboard from "./career/CareerDashboard";
import ResumeAnalyser from "./career/ResumeAnalyser";
import SkillsAssessment from "./career/SkillsAssessment";
import ImprovementSuggestions from "./career/ImprovementSuggestions";
import CareerHistory from "./career/CareerHistory";
import ModeBanner from "./ModeBanner";
import { useAppMode } from "@/lib/context/AppModeContext";
import { CareerProvider, useCareer } from "@/lib/context/CareerContext";
import type { CareerTab } from "@/lib/types";

const PAGE_TITLES: Record<CareerTab, string> = {
  dash: "Career Dashboard",
  resume: "Resume Analyser",
  skills: "Skills Assessment",
  improve: "Improvement Suggestions",
  history: "Analysis History",
};

function CareerBody({
  tab,
  onTabChange,
}: {
  tab: CareerTab;
  onTabChange: (t: CareerTab) => void;
}) {
  const { mode } = useAppMode();
  const { loading, error, reload } = useCareer();

  if (mode === "real" && loading) {
    return (
      <div style={{ display: "grid", placeItems: "center", minHeight: 320, color: "var(--mute)", fontSize: 14 }}>
        Loading your career records…
      </div>
    );
  }

  if (mode === "real" && error) {
    return (
      <div style={{
        padding: "22px 24px", borderRadius: 20,
        background: "#fde8e8", border: "1px solid rgba(192,57,43,.25)",
        color: "#c0392b", fontSize: 14, display: "grid", gap: 12,
      }}>
        <div style={{ fontWeight: 700 }}>Could not load your career records</div>
        <div style={{ fontSize: 13, color: "#8a3b31" }}>{error}</div>
        <button
          onClick={reload}
          className="btn-career"
          style={{ justifySelf: "start", padding: "9px 18px", fontSize: 13 }}
        >
          Retry
        </button>
      </div>
    );
  }

  switch (tab) {
    case "dash":
      return <CareerDashboard onTabChange={onTabChange} />;
    case "resume":
      return <ResumeAnalyser />;
    case "skills":
      return <SkillsAssessment />;
    case "improve":
      return <ImprovementSuggestions />;
    case "history":
      return <CareerHistory onSelectAnalysis={() => onTabChange("dash")} />;
  }
}

export default function CareerShell() {
  const [tab, setTab] = useState<CareerTab>("dash");
  const { mode, user } = useAppMode();

  useEffect(() => {
    document.title = `GradePath | ${PAGE_TITLES[tab]}`;
  }, [tab]);

  const headerSub = mode === "demo"
    ? "Demo Mode · Sample data only"
    : user
    ? `Real Mode · ${user.display_name ?? user.email ?? "Student"}`
    : "Real Mode";

  return (
    <CareerProvider>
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

            <CareerBody tab={tab} onTabChange={setTab} />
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
    </CareerProvider>
  );
}
