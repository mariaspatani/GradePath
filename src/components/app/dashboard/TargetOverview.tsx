"use client";

import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import ProgressBar from "@/components/ui/ProgressBar";
import EmptyState from "@/components/ui/EmptyState";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import { fmt } from "@/lib/demoData";

const NA = "Not available";

export default function TargetOverview() {
  const d = useAcademicData();

  const totalRem = d.remCredits + d.projCredits;
  const need =
    d.targetCgpa != null && totalRem > 0
      ? (d.targetCgpa * (d.doneCredits + totalRem) - d.donePoints) / totalRem
      : null;
  const achievable = need != null && need <= 10;
  const progress =
    d.currentCgpa != null && d.targetCgpa != null && d.targetCgpa > 0
      ? Math.min(d.currentCgpa / d.targetCgpa, 1)
      : 0;

  const rows = [
    { label: "Current CGPA", value: d.currentCgpa != null ? fmt(d.currentCgpa) : NA, color: "#3d7a5b", bg: "#dcefe5", tag: d.currentCgpa != null ? "Verified" : null },
    { label: "Target CGPA", value: d.targetCgpa != null ? fmt(d.targetCgpa, 1) : NA, color: "var(--violet)", bg: "var(--lav)", tag: d.targetCgpa != null ? "Goal" : null },
    { label: "Completed credits", value: `${d.doneCredits}`, color: "var(--ink)", bg: "var(--pearl)", tag: null },
    { label: "Remaining credits", value: totalRem > 0 ? `${totalRem}` : NA, color: "var(--ink)", bg: "var(--pearl)", tag: null },
    { label: "Required avg SGPA", value: need != null ? fmt(need) : NA, color: achievable ? "#3d7a5b" : "#c0392b", bg: achievable ? "#dcefe5" : "#fde8e8", tag: need != null ? (achievable ? "Achievable" : "Revise target") : null },
  ];

  return (
    <Card>
      <SectionHeader title="Target CGPA Overview" />

      {d.targetCgpa != null ? (
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--mute)", marginBottom: 6 }}>
            <span>CGPA progress toward target</span>
            <span style={{ fontWeight: 700, color: "var(--violet)" }}>{Math.round(progress * 100)}%</span>
          </div>
          <ProgressBar value={progress} color="var(--peri)" height={12} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--mute)", marginTop: 4 }}>
            <span>0</span>
            <span>{d.targetCgpa} target</span>
            <span>10</span>
          </div>
        </div>
      ) : (
        <div style={{ marginBottom: 20 }}>
          <EmptyState
            compact
            title="No target set"
            message="A target CGPA is not stored for your account yet. Use the CGPA Planner to explore goals."
          />
        </div>
      )}

      {/* Stats grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {rows.map((r) => (
          <div key={r.label} style={{
            padding: "12px 14px", borderRadius: 16,
            background: r.bg, border: "1px solid rgba(255,255,255,.7)",
          }}>
            <div style={{ fontSize: 11, color: "var(--mute)", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em" }}>{r.label}</div>
            <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: r.value === NA ? 15 : 22, color: r.color, marginTop: 2 }}>{r.value}</div>
            {r.tag && <div style={{ fontSize: 11, color: r.color, fontWeight: 600, marginTop: 3 }}>{r.tag}</div>}
          </div>
        ))}
      </div>
    </Card>
  );
}
