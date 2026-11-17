"use client";

import { useState } from "react";
import Sidebar from "./Sidebar";
import Dashboard from "./dashboard/Dashboard";
import Planner from "./planner/Planner";
import Scenarios from "./scenarios/Scenarios";
import type { AppTab } from "@/lib/types";

interface AppShellProps {
  onGoHome: () => void;
}

export default function AppShell({ onGoHome }: AppShellProps) {
  const [tab, setTab] = useState<AppTab>("dash");

  const content = {
    dash: <Dashboard onTabChange={setTab} />,
    plan: <Planner />,
    scen: <Scenarios />,
  }[tab];

  return (
    <div
      className="app-shell"
      style={{
        display: "grid",
        gridTemplateColumns: "230px 1fr",
        gap: 24,
        maxWidth: 1280,
        margin: "0 auto",
        padding: 22,
      }}
    >
      <Sidebar activeTab={tab} onTabChange={setTab} onGoHome={onGoHome} />
      <main style={{ minWidth: 0 }}>{content}</main>

      <style>{`
        @media (max-width: 900px) {
          .app-shell {
            grid-template-columns: 1fr !important;
            padding: 14px 14px 96px !important;
          }
        }
      `}</style>
    </div>
  );
}
