"use client";

import type { AppTab } from "@/lib/types";
import WelcomeBanner from "./WelcomeBanner";
import MetricCards from "./MetricCards";
import AcademicJourney from "./AcademicJourney";
import CGPAChart from "./CGPAChart";
import QuickActions from "./QuickActions";
import RecentActivity from "./RecentActivity";

interface DashboardProps {
  onTabChange: (tab: AppTab) => void;
}

export default function Dashboard({ onTabChange }: DashboardProps) {
  return (
    <div>
      <WelcomeBanner />
      <MetricCards />

      {/* Two-column section: bar chart + line chart */}
      <div
        className="grid2"
        style={{
          display: "grid",
          gridTemplateColumns: "1.5fr 1fr",
          gap: 18,
          marginBottom: 18,
        }}
      >
        <AcademicJourney />
        <CGPAChart />
      </div>

      <QuickActions onTabChange={onTabChange} />
      <RecentActivity />

      <style>{`
        @media (max-width: 900px) {
          .grid2 { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
