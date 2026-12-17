"use client";

import { useState } from "react";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import DemoBadge from "@/components/ui/DemoBadge";
import ProgressBar from "@/components/ui/ProgressBar";
import EmptyState from "@/components/ui/EmptyState";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import { useAppMode } from "@/lib/context/AppModeContext";
import { GRADE_COLORS } from "@/lib/demoData";

export default function SubjectPerformance() {
  const d = useAcademicData();
  const { mode } = useAppMode();
  const [view, setView] = useState<"best" | "needs">("best");

  const sorted = [...d.subjectRecords].sort((a, b) => b.gradePoint - a.gradePoint);
  const best = sorted.slice(0, 5);
  const needs = [...d.subjectRecords].sort((a, b) => a.gradePoint - b.gradePoint).slice(0, 5);
  const shown = view === "best" ? best : needs;

  const tabStyle = (active: boolean): React.CSSProperties => ({
    padding: "5px 14px", borderRadius: 99, fontSize: 12, fontWeight: 600,
    background: active ? "linear-gradient(180deg,#fff,var(--pearl))" : "transparent",
    color: active ? "var(--violet)" : "var(--mute)",
    boxShadow: active ? "var(--raise)" : "none",
    border: 0, cursor: "pointer", transition: "all .15s",
  });

  if (d.subjectRecords.length === 0) {
    return (
      <Card>
        <SectionHeader title="Subject Performance" />
        <EmptyState
          compact
          title="No subject results yet"
          message="Your strongest and weakest subjects will appear once your results are added."
        />
      </Card>
    );
  }

  return (
    <Card>
      <SectionHeader
        title="Subject Performance"
        action={
          <div style={{ display: "flex", gap: 4, padding: 4, background: "var(--pearl)", borderRadius: 99, boxShadow: "var(--inset)" }}>
            <button style={tabStyle(view === "best")} onClick={() => setView("best")}>Strongest</button>
            <button style={tabStyle(view === "needs")} onClick={() => setView("needs")}>Needs work</button>
          </div>
        }
      />
      {mode === "demo" && <DemoBadge />}
      <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
        {shown.map((s) => (
          <div key={s.code} style={{ display: "flex", gap: 12, alignItems: "center" }}>
            {/* Grade pill */}
            <div style={{
              width: 36, height: 36, borderRadius: 10, display: "grid", placeItems: "center",
              background: `${GRADE_COLORS[s.grade]}22`, flexShrink: 0,
              border: `1.5px solid ${GRADE_COLORS[s.grade]}66`,
            }}>
              <span style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 13, color: GRADE_COLORS[s.grade] }}>
                {s.grade}
              </span>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "70%" }}>
                  {s.name}
                </span>
                <span style={{ fontSize: 12, color: "var(--mute)", whiteSpace: "nowrap" }}>
                  {s.credits} cr · S{s.sem}
                </span>
              </div>
              <ProgressBar value={s.gradePoint / 10} color={GRADE_COLORS[s.grade]} height={6} />
            </div>
            <div style={{ width: 28, textAlign: "right" }}>
              <span style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 14, color: GRADE_COLORS[s.grade] }}>
                {s.gradePoint}
              </span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
