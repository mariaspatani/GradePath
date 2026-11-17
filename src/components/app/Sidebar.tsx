"use client";

import Logo from "@/components/ui/Logo";
import type { AppTab } from "@/lib/types";

interface SidebarProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  onGoHome: () => void;
}

const TABS: { id: AppTab; label: string; icon: React.ReactNode }[] = [
  {
    id: "dash",
    label: "Dashboard",
    icon: (
      <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="9" />
        <rect x="14" y="3" width="7" height="5" />
        <rect x="14" y="12" width="7" height="9" />
        <rect x="3" y="16" width="7" height="5" />
      </svg>
    ),
  },
  {
    id: "plan",
    label: "Planner",
    icon: (
      <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="4" />
      </svg>
    ),
  },
  {
    id: "scen",
    label: "Scenarios",
    icon: (
      <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 6h16M4 12h10M4 18h6" />
      </svg>
    ),
  },
];

export default function Sidebar({ activeTab, onTabChange, onGoHome }: SidebarProps) {
  return (
    <aside
      role="tablist"
      aria-label="Sections"
      className="sidebar"
      style={{
        position: "sticky",
        top: 22,
        alignSelf: "start",
        background: "rgba(255,255,255,.65)",
        backdropFilter: "blur(16px)",
        borderRadius: 28,
        padding: "20px 14px",
        boxShadow: "var(--raise)",
        border: "1px solid #fff",
      }}
    >
      <div style={{ padding: "0 10px 18px" }}>
        <Logo />
      </div>

      {TABS.map((t) => {
        const active = t.id === activeTab;
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={active}
            onClick={() => onTabChange(t.id)}
            style={{
              display: "flex",
              gap: 12,
              alignItems: "center",
              width: "100%",
              padding: "12px 14px",
              borderRadius: 16,
              background: active ? "#fff" : "none",
              fontWeight: 600,
              color: active ? "var(--violet)" : "var(--mute)",
              textAlign: "left",
              boxShadow: active ? "var(--raise)" : "none",
              transition: "background .2s",
              border: 0,
              cursor: "pointer",
            }}
          >
            {t.icon}
            {t.label}
          </button>
        );
      })}

      {/* Home back-link */}
      <button
        onClick={onGoHome}
        style={{
          display: "flex",
          gap: 12,
          alignItems: "center",
          width: "100%",
          padding: "12px 14px",
          borderRadius: 16,
          background: "none",
          fontWeight: 600,
          color: "var(--mute)",
          textAlign: "left",
          border: 0,
          cursor: "pointer",
          transition: "background .2s",
        }}
      >
        <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 18l-6-6 6-6" />
        </svg>
        Home
      </button>

      {/* Demo notice */}
      <div
        style={{
          marginTop: 18,
          fontSize: 12,
          color: "var(--mute)",
          background: "var(--pearl)",
          borderRadius: 14,
          padding: "10px 12px",
          boxShadow: "var(--inset)",
        }}
      >
        Demonstration data. CGPA here is a credit-weighted mean of SGPA; official
        KTU rules are to be configured.
      </div>

      {/* Mobile bottom-bar overrides */}
      <style>{`
        @media (max-width: 900px) {
          .sidebar {
            position: fixed !important;
            left: 12px !important;
            right: 12px !important;
            bottom: calc(12px + env(safe-area-inset-bottom, 0px)) !important;
            top: auto !important;
            z-index: 20 !important;
            padding: 8px !important;
            border-radius: 24px !important;
            display: flex !important;
            flex-direction: row !important;
          }
          .sidebar > div:first-child,
          .sidebar > div:last-child { display: none !important; }
          .sidebar button {
            flex-direction: column !important;
            gap: 2px !important;
            font-size: 11px !important;
            padding: 8px 4px !important;
            justify-content: center !important;
            align-items: center !important;
            text-align: center !important;
          }
        }
      `}</style>
    </aside>
  );
}
