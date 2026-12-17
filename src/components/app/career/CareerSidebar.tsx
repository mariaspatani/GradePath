"use client";

import { useRouter } from "next/navigation";
import Logo from "@/components/ui/Logo";
import { useAppMode } from "@/lib/context/AppModeContext";
import type { CareerTab } from "@/lib/types";

interface CareerSidebarProps {
  activeTab: CareerTab;
  onTabChange: (tab: CareerTab) => void;
}

interface NavItem { id: CareerTab; label: string; icon: React.ReactNode }

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor"
      strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <path d={d} />
    </svg>
  );
}

const NAV: NavItem[] = [
  {
    id: "dash", label: "Dashboard",
    icon: (
      <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
        <rect x="3" y="3" width="7" height="9" /><rect x="14" y="3" width="7" height="5" />
        <rect x="14" y="12" width="7" height="9" /><rect x="3" y="16" width="7" height="5" />
      </svg>
    ),
  },
  { id: "resume",  label: "Resume Analyser", icon: <Icon d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M9 13h6M9 17h6" /> },
  { id: "skills",  label: "Skills Assessment", icon: <Icon d="M12 15a3 3 0 100-6 3 3 0 000 6zM4 20V10M10 20V4M16 20v-7M22 20H2" /> },
  { id: "improve", label: "Improvement Tips", icon: <Icon d="M12 2l2.4 5 5.6.8-4 4 1 5.6L12 15l-5 2.4 1-5.6-4-4 5.6-.8z" /> },
  { id: "history", label: "Analysis History", icon: <Icon d="M3 3v5h5M3.05 13A9 9 0 1012 3a9 9 0 00-7 3.35L3 8M12 7v5l4 2" /> },
];

export default function CareerSidebar({ activeTab, onTabChange }: CareerSidebarProps) {
  const router = useRouter();
  const { mode } = useAppMode();

  const tabBtn = (t: NavItem) => {
    const active = t.id === activeTab;
    return (
      <button
        key={t.id}
        role="tab"
        aria-selected={active}
        onClick={() => onTabChange(t.id)}
        className="csidebar-btn"
        style={{
          display: "flex", gap: 10, alignItems: "center",
          width: "100%", padding: "9px 12px", borderRadius: 12,
          background: active
            ? "linear-gradient(135deg, rgba(13,148,136,.14), rgba(5,150,105,.08))"
            : "transparent",
          fontWeight: 600, fontSize: 13,
          color: active ? "var(--career-1)" : "var(--mute)",
          textAlign: "left",
          border: active ? "1px solid rgba(13,148,136,.2)" : "1px solid transparent",
          cursor: "pointer", transition: "all .15s", position: "relative",
        }}
      >
        {active && (
          <div style={{
            position: "absolute", left: 0, top: "50%", transform: "translateY(-50%)",
            width: 3, height: "60%", borderRadius: "0 3px 3px 0",
            background: "linear-gradient(180deg, var(--career-3), var(--career-1))",
          }} />
        )}
        <span style={{
          display: "grid", placeItems: "center", width: 28, height: 28, borderRadius: 8, flexShrink: 0,
          background: active ? "rgba(13,148,136,.12)" : "transparent", transition: "background .15s",
        }}>
          {t.icon}
        </span>
        <span className="csidebar-label" style={{ flex: 1 }}>{t.label}</span>
      </button>
    );
  };

  return (
    <aside
      role="tablist"
      aria-label="Career navigation"
      className="csidebar"
      style={{
        position: "sticky", top: 16, alignSelf: "start",
        background: "rgba(255,255,255,.72)",
        backdropFilter: "blur(24px) saturate(200%)",
        WebkitBackdropFilter: "blur(24px) saturate(200%)",
        borderRadius: 24, padding: "16px 10px",
        boxShadow: "0 1px 0 rgba(255,255,255,.9) inset, 0 24px 48px -12px rgba(13,148,136,.18), 0 2px 8px rgba(13,148,136,.08)",
        border: "1px solid rgba(255,255,255,.85)",
        display: "flex", flexDirection: "column", maxHeight: "calc(100vh - 32px)",
      }}
    >
      <div style={{ padding: "4px 8px 14px", flexShrink: 0 }}>
        <Logo />
      </div>

      {/* Module + mode chip */}
      <div style={{
        margin: "0 2px 12px", padding: "7px 10px", borderRadius: 10,
        background: "linear-gradient(135deg,#ccfbf1,#a7f3d0)",
        fontSize: 11, fontWeight: 700, color: "#065f46",
        display: "flex", alignItems: "center", gap: 6, flexShrink: 0,
      }}>
        <span>💼</span>
        Career · {mode === "demo" ? "Demo" : "Real"}
      </div>

      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 2 }}>
        <div style={{
          padding: "10px 12px 4px", fontSize: 10, fontWeight: 800,
          color: "rgba(107,96,128,.5)", textTransform: "uppercase", letterSpacing: ".1em",
        }}>
          Career
        </div>
        {NAV.map(tabBtn)}
      </div>

      <button
        onClick={() => router.push("/modules")}
        style={{
          display: "flex", gap: 10, alignItems: "center",
          width: "100%", padding: "9px 12px", borderRadius: 12, marginTop: 8,
          background: "transparent", fontWeight: 600, fontSize: 13, color: "var(--mute)",
          border: "1px solid transparent", cursor: "pointer", transition: "all .15s",
        }}
        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "var(--ink)"; (e.currentTarget as HTMLElement).style.background = "rgba(0,0,0,.03)"; }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "var(--mute)"; (e.currentTarget as HTMLElement).style.background = "transparent"; }}
      >
        <span style={{ display: "grid", placeItems: "center", width: 28, height: 28, borderRadius: 8, flexShrink: 0 }}>
          <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </span>
        <span className="csidebar-label">Switch Module</span>
      </button>

      <style>{`
        .csidebar-btn:hover:not([aria-selected="true"]) {
          color: var(--ink) !important;
          background: rgba(0,0,0,.03) !important;
        }
        @media (max-width: 900px) {
          .csidebar {
            position: fixed !important;
            left: 10px !important; right: 10px !important;
            bottom: calc(10px + env(safe-area-inset-bottom,0px)) !important;
            top: auto !important; z-index: 50 !important;
            padding: 6px 8px !important; border-radius: 20px !important;
            flex-direction: row !important; overflow-x: auto !important;
            max-height: none !important; gap: 0 !important; align-items: center !important;
          }
          .csidebar > div:first-child,
          .csidebar > div:nth-child(2),
          .csidebar > button:last-of-type { display: none !important; }
          .csidebar-btn {
            flex-direction: column !important; gap: 2px !important;
            padding: 6px 4px !important; border-radius: 12px !important;
            min-width: 60px !important; border: none !important;
            justify-content: center !important; align-items: center !important;
          }
          .csidebar-btn span:first-of-type { width: 24px !important; height: 24px !important; }
          .csidebar-label { font-size: 9px !important; display: block !important; }
          .csidebar-btn > div { display: none !important; }
        }
      `}</style>
    </aside>
  );
}
