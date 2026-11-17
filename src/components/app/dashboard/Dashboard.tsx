"use client";

import { useState } from "react";
import type { AppTab } from "@/lib/types";
import WelcomeBanner from "./WelcomeBanner";
import MetricCards from "./MetricCards";
import AcademicJourney from "./AcademicJourney";
import CGPAChart from "./CGPAChart";
import QuickActions from "./QuickActions";
import RecentActivity from "./RecentActivity";
import GradeDistribution from "./GradeDistribution";
import SubjectPerformance from "./SubjectPerformance";
import AcademicInsights from "./AcademicInsights";
import TargetOverview from "./TargetOverview";
import DashboardFilters from "./DashboardFilters";

interface DashboardProps {
  onTabChange: (tab: AppTab) => void;
}

export default function Dashboard({ onTabChange }: DashboardProps) {
  const [activeSem, setActiveSem] = useState("All semesters");

  return (
    <div style={{ paddingBottom: 24 }}>
      {/* Welcome banner */}
      <WelcomeBanner />

      {/* Filters */}
      <div style={{ marginTop: 18 }}>
        <DashboardFilters activeSem={activeSem} onSemChange={setActiveSem} />
      </div>

      {/* Metric cards */}
      <MetricCards />

      {/* Row: Academic journey + CGPA chart */}
      <div className="grid2" style={{ display:"grid", gridTemplateColumns:"1.5fr 1fr", gap:18, marginBottom:18 }}>
        <AcademicJourney />
        <CGPAChart />
      </div>

      {/* Row: Grade distribution + Subject performance */}
      <div className="grid2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:18, marginBottom:18 }}>
        <GradeDistribution />
        <SubjectPerformance />
      </div>

      {/* Row: Academic insights + Target overview */}
      <div className="grid2" style={{ display:"grid", gridTemplateColumns:"1.3fr 1fr", gap:18, marginBottom:18 }}>
        <AcademicInsights />
        <TargetOverview />
      </div>

      {/* Quick actions */}
      <QuickActions onTabChange={onTabChange} />

      {/* Recent activity */}
      <RecentActivity />

      <style>{`
        @media (max-width: 900px) {
          .grid2 { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
