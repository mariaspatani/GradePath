"use client";

import type { AppTab } from "@/lib/types";

interface QuickActionsProps {
  onTabChange: (tab: AppTab) => void;
}

// Every quick action maps to an existing page/tab. "Add previous results"
// opens the Previous Results page, which hosts the marksheet upload section
// and the semester-result entry form.
const ACTIONS: { label: string; sub: string; tab: AppTab }[] = [
  { label: "Add previous results", sub: "Sem 1–5", tab: "results" },
  { label: "Enter current marks", sub: "Sem 6", tab: "current" },
  { label: "Calculate SGPA", sub: "", tab: "sgpa" },
  { label: "Plan target CGPA", sub: "", tab: "plan" },
  { label: "Compare scenarios", sub: "", tab: "scen" },
];

export default function QuickActions({ onTabChange }: QuickActionsProps) {
  return (
    <div
      className="actions-grid"
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(5, 1fr)",
        gap: 14,
        marginBottom: 18,
      }}
    >
      {ACTIONS.map((a) => (
        <button
          key={a.label}
          onClick={() => onTabChange(a.tab)}
          style={{
            padding: "16px 12px",
            borderRadius: 22,
            background: "linear-gradient(180deg,#fff,var(--pearl))",
            boxShadow: "var(--raise)",
            fontWeight: 600,
            fontSize: 14,
            textAlign: "center",
            border: "1px solid #fff",
            cursor: "pointer",
            transition: "transform .15s",
            color: "var(--ink)",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform =
              "translateY(-4px)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = "";
          }}
          onMouseDown={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform =
              "translateY(1px)";
          }}
        >
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: 15,
              display: "grid",
              placeItems: "center",
              margin: "0 auto 10px",
              boxShadow: "var(--inset)",
              background: "var(--lav)",
            }}
          >
            <svg
              viewBox="0 0 24 24"
              width={22}
              height={22}
              fill="none"
              stroke="var(--violet)"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </div>
          {a.label}
          <small
            style={{
              display: "block",
              fontWeight: 500,
              color: "var(--mute)",
              fontSize: 12,
              minHeight: "1em",
            }}
          >
            {a.sub || "\u00a0"}
          </small>
        </button>
      ))}

      <style>{`
        @media (max-width: 900px) {
          .actions-grid { grid-template-columns: repeat(2,1fr) !important; }
        }
      `}</style>
    </div>
  );
}
