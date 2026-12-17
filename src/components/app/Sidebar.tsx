"use client";

import Logo from "@/components/ui/Logo";
import { useAppMode } from "@/lib/context/AppModeContext";
import type { AppTab } from "@/lib/types";

interface SidebarProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  onGoHome: () => void;
}

interface NavItem { id: AppTab; label: string; icon: React.ReactNode }

function Icon({ d, viewBox = "0 0 24 24" }: { d: string; viewBox?: string }) {
  return (
    <svg viewBox={viewBox} width={18} height={18} fill="none" stroke="currentColor"
      strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
      style={{ flexShrink: 0 }}>
      <path d={d} />
    </svg>
  );
}

const NAV: NavItem[] = [
  {
    id: "dash", label: "Dashboard",
    icon: <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <rect x="3" y="3" width="7" height="9" /><rect x="14" y="3" width="7" height="5" />
      <rect x="14" y="12" width="7" height="9" /><rect x="3" y="16" width="7" height="5" />
    </svg>
  },
  { id: "profile",   label: "Academic Profile",    icon: <Icon d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z" /> },
  { id: "results",   label: "Previous Results",     icon: <Icon d="M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" /> },
  { id: "current",   label: "Current Semester",     icon: <Icon d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /> },
  { id: "sgpa",      label: "SGPA Calculator",      icon: <Icon d="M4 7h16M4 12h8m-8 5h16M12 7v10" /> },
  { id: "plan",      label: "CGPA Planner",
    icon: <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" />
    </svg>
  },
  { id: "scen",      label: "Scenarios",            icon: <Icon d="M4 6h16M4 12h10M4 18h6" /> },
  { id: "analytics", label: "Analytics",            icon: <Icon d="M4 20V10M10 20V4M16 20v-7M22 20H2" /> },
  { id: "settings",  label: "Settings",             icon: <Icon d="M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z" /> },
];

const GROUPS = [
  { label: "Overview",  ids: ["dash", "profile"] },
  { label: "Academics", ids: ["results", "current", "sgpa"] },
  { label: "Planning",  ids: ["plan", "scen", "analytics"] },
  { label: "",          ids: ["settings"] },
];

export default function Sidebar({ activeTab, onTabChange, onGoHome }: SidebarProps) {
  const { mode } = useAppMode();

  const tabBtn = (t: NavItem) => {
    const active = t.id === activeTab;
    return (
      <button
        key={t.id}
        role="tab"
        aria-selected={active}
        onClick={() => onTabChange(t.id)}
        className="sidebar-btn"
        style={{
          display: "flex", gap: 10, alignItems: "center",
          width: "100%", padding: "9px 12px", borderRadius: 12,
          background: active
            ? "linear-gradient(135deg, rgba(79,70,229,.12), rgba(124,58,237,.08))"
            : "transparent",
          fontWeight: 600, fontSize: 13,
          color: active ? "var(--acad-1)" : "var(--mute)",
          textAlign: "left",
          border: active ? "1px solid rgba(79,70,229,.18)" : "1px solid transparent",
          cursor: "pointer",
          transition: "all .15s",
          position: "relative",
        }}
      >
        {/* Active indicator */}
        {active && (
          <div style={{
            position: "absolute", left: 0, top: "50%",
            transform: "translateY(-50%)",
            width: 3, height: "60%", borderRadius: "0 3px 3px 0",
            background: "linear-gradient(180deg, var(--acad-1), var(--acad-2))",
          }} />
        )}
        <span style={{
          display: "grid", placeItems: "center",
          width: 28, height: 28, borderRadius: 8, flexShrink: 0,
          background: active ? "rgba(79,70,229,.12)" : "transparent",
          transition: "background .15s",
        }}>
          {t.icon}
        </span>
        <span className="sidebar-label" style={{ flex: 1 }}>{t.label}</span>
      </button>
    );
  };

  return (
    <aside
      role="tablist"
      aria-label="Navigation"
      className="sidebar"
      style={{
        position: "sticky", top: 16, alignSelf: "start",
        background: "rgba(255,255,255,.72)",
        backdropFilter: "blur(24px) saturate(200%)",
        WebkitBackdropFilter: "blur(24px) saturate(200%)",
        borderRadius: 24, padding: "16px 10px",
        boxShadow: "0 1px 0 rgba(255,255,255,.9) inset, 0 24px 48px -12px rgba(91,75,154,.18), 0 2px 8px rgba(91,75,154,.08)",
        border: "1px solid rgba(255,255,255,.85)",
        display: "flex", flexDirection: "column",
        maxHeight: "calc(100vh - 32px)",
      }}
    >
      {/* Logo */}
      <div style={{ padding: "4px 8px 14px", flexShrink: 0 }}>
        <Logo />
      </div>

      {/* Mode chip */}
      <div style={{
        margin: "0 2px 12px",
        padding: "7px 10px", borderRadius: 10,
        background: mode === "demo"
          ? "linear-gradient(135deg,#fef3c7,#fde68a)"
          : "linear-gradient(135deg,#d1fae5,#a7f3d0)",
        fontSize: 11, fontWeight: 700,
        color: mode === "demo" ? "#92400e" : "#065f46",
        display: "flex", alignItems: "center", gap: 6,
        flexShrink: 0,
      }}>
        <span>{mode === "demo" ? "⚡" : "✓"}</span>
        {mode === "demo" ? "Demo Mode" : "Real Mode"}
      </div>

      {/* Nav groups */}
      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 2 }}>
        {GROUPS.map((g, gi) => (
          <div key={gi}>
            {g.label && (
              <div style={{
                padding: "10px 12px 4px",
                fontSize: 10, fontWeight: 800,
                color: "rgba(107,96,128,.5)",
                textTransform: "uppercase", letterSpacing: ".1em",
              }}>
                {g.label}
              </div>
            )}
            {NAV.filter(t => g.ids.includes(t.id)).map(tabBtn)}
            {gi < GROUPS.length - 1 && (
              <div style={{ height: 1, background: "rgba(230,224,245,.6)", margin: "8px 10px" }} />
            )}
          </div>
        ))}
      </div>

      {/* Home button */}
      <button
        onClick={onGoHome}
        style={{
          display: "flex", gap: 10, alignItems: "center",
          width: "100%", padding: "9px 12px", borderRadius: 12,
          marginTop: 8,
          background: "transparent",
          fontWeight: 600, fontSize: 13, color: "var(--mute)",
          border: "1px solid transparent",
          cursor: "pointer", transition: "all .15s",
        }}
        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "var(--ink)"; (e.currentTarget as HTMLElement).style.background = "rgba(0,0,0,.03)"; }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "var(--mute)"; (e.currentTarget as HTMLElement).style.background = "transparent"; }}
      >
        <span style={{ display: "grid", placeItems: "center", width: 28, height: 28, borderRadius: 8, flexShrink: 0 }}>
          <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </span>
        <span className="sidebar-label">Switch Module</span>
      </button>

      {/* Mobile bottom bar */}
      <style>{`
        .sidebar-btn:hover:not([aria-selected="true"]) {
          color: var(--ink) !important;
          background: rgba(0,0,0,.03) !important;
        }
        @media (max-width: 900px) {
          .sidebar {
            position: fixed !important;
            left: 10px !important; right: 10px !important;
            bottom: calc(10px + env(safe-area-inset-bottom,0px)) !important;
            top: auto !important; z-index: 50 !important;
            padding: 6px 8px !important;
            border-radius: 20px !important;
            flex-direction: row !important;
            overflow-x: auto !important;
            max-height: none !important;
            gap: 0 !important;
            align-items: center !important;
          }
          .sidebar > div:first-child,
          .sidebar > div:nth-child(2),
          .sidebar > button:last-of-type { display: none !important; }
          .sidebar-btn {
            flex-direction: column !important;
            gap: 2px !important; padding: 6px 4px !important;
            border-radius: 12px !important; min-width: 54px !important;
            border: none !important;
            justify-content: center !important; align-items: center !important;
          }
          .sidebar-btn span:first-of-type { width: 24px !important; height: 24px !important; }
          .sidebar-label { font-size: 9px !important; display: block !important; }
          .sidebar-btn > div { display: none !important; }
        }
      `}</style>
    </aside>
  );
}
