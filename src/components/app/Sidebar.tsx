"use client";

import Logo from "@/components/ui/Logo";
import type { AppTab } from "@/lib/types";

interface SidebarProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  onGoHome: () => void;
}

interface NavItem {
  id: AppTab;
  label: string;
  icon: React.ReactNode;
  group?: string;
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink:0 }}>
      <path d={d}/>
    </svg>
  );
}

function IconCircles() {
  return (
    <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink:0 }}>
      <circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>
    </svg>
  );
}

function IconRects() {
  return (
    <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink:0 }}>
      <rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/>
      <rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>
    </svg>
  );
}

const NAV: NavItem[] = [
  { id:"dash",      label:"Dashboard",         icon:<IconRects /> },
  { id:"profile",   label:"Academic Profile",  icon:<Icon d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z"/> },
  { id:"results",   label:"Previous Results",  icon:<Icon d="M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/> },
  { id:"current",   label:"Current Semester",  icon:<Icon d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/> },
  { id:"sgpa",      label:"SGPA Calculator",   icon:<Icon d="M4 7h16M4 12h8m-8 5h16M12 7v10"/> },
  { id:"plan",      label:"CGPA Planner",      icon:<IconCircles /> },
  { id:"scen",      label:"Scenarios",         icon:<Icon d="M4 6h16M4 12h10M4 18h6"/> },
  { id:"analytics", label:"Analytics",         icon:<Icon d="M4 20V10M10 20V4M16 20v-7M22 20H2"/> },
  { id:"settings",  label:"Settings",          icon:<Icon d="M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/> },
];

// Sections with dividers
const GROUPS = [
  { label:"Overview", ids:["dash","profile"] },
  { label:"Academics", ids:["results","current","sgpa"] },
  { label:"Planning", ids:["plan","scen","analytics"] },
  { label:"", ids:["settings"] },
];

export default function Sidebar({ activeTab, onTabChange, onGoHome }: SidebarProps) {
  const tabBtn = (t: NavItem) => {
    const active = t.id === activeTab;
    return (
      <button key={t.id} role="tab" aria-selected={active} onClick={() => onTabChange(t.id)}
        style={{
          display:"flex", gap:12, alignItems:"center", width:"100%",
          padding:"10px 14px", borderRadius:14,
          background: active ? "#fff" : "none",
          fontWeight:600, fontSize:14,
          color: active ? "var(--violet)" : "var(--mute)",
          textAlign:"left",
          boxShadow: active ? "var(--raise)" : "none",
          transition:"all .18s", border:0, cursor:"pointer",
        }}
        onMouseEnter={e => { if(!active)(e.currentTarget as HTMLElement).style.color="var(--ink)"; }}
        onMouseLeave={e => { if(!active)(e.currentTarget as HTMLElement).style.color="var(--mute)"; }}
      >
        {t.icon}
        <span className="sidebar-label">{t.label}</span>
      </button>
    );
  };

  return (
    <aside role="tablist" aria-label="Sections" className="sidebar"
      style={{
        position:"sticky", top:22, alignSelf:"start",
        background:"rgba(255,255,255,.65)", backdropFilter:"blur(16px)",
        borderRadius:28, padding:"18px 12px",
        boxShadow:"var(--raise)", border:"1px solid #fff",
        display:"flex", flexDirection:"column",
      }}
    >
      {/* Logo */}
      <div style={{ padding:"0 10px 16px", flexShrink:0 }}>
        <Logo />
      </div>

      {/* Nav groups */}
      <div style={{ flex:1, overflowY:"auto" }}>
        {GROUPS.map((g, gi) => (
          <div key={gi}>
            {g.label && (
              <div style={{ padding:"10px 14px 4px", fontSize:10, fontWeight:800, color:"var(--lav)", textTransform:"uppercase", letterSpacing:".08em" }}>
                {g.label}
              </div>
            )}
            {NAV.filter(t => g.ids.includes(t.id)).map(tabBtn)}
            {gi < GROUPS.length-1 && (
              <div style={{ height:1, background:"var(--lav)", margin:"10px 14px" }} />
            )}
          </div>
        ))}
      </div>

      {/* Home */}
      <button onClick={onGoHome}
        style={{
          display:"flex", gap:12, alignItems:"center", width:"100%",
          padding:"10px 14px", borderRadius:14, marginTop:10,
          background:"none", fontWeight:600, color:"var(--mute)",
          border:0, cursor:"pointer", transition:"color .18s",
        }}
        onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.color="var(--ink)";}}
        onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.color="var(--mute)";}}
      >
        <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink:0 }}>
          <path d="M15 18l-6-6 6-6"/>
        </svg>
        <span className="sidebar-label">Home</span>
      </button>

      {/* Demo notice */}
      <div className="sidebar-demo"
        style={{
          marginTop:12, fontSize:11, color:"var(--mute)",
          background:"var(--pearl)", borderRadius:14,
          padding:"8px 12px", boxShadow:"var(--inset)", lineHeight:1.5,
        }}
      >
        Demo data · KTU rules TBD
      </div>

      {/* Mobile bottom bar overrides */}
      <style>{`
        @media (max-width: 900px) {
          .sidebar {
            position: fixed !important; left:12px !important; right:12px !important;
            bottom: calc(12px + env(safe-area-inset-bottom,0px)) !important;
            top:auto !important; z-index:20 !important; padding:6px !important;
            border-radius:24px !important; flex-direction:row !important;
            overflow-x:auto !important; gap:0 !important;
          }
          .sidebar > div:first-child,
          .sidebar-demo { display:none !important; }
          .sidebar > div { overflow:visible; }
          .sidebar button {
            flex-direction:column !important; gap:2px !important;
            font-size:10px !important; padding:6px 6px !important;
            justify-content:center !important; align-items:center !important;
            text-align:center !important; min-width:52px !important; border-radius:12px !important;
          }
          .sidebar-label { font-size:10px; }
        }
      `}</style>
    </aside>
  );
}
