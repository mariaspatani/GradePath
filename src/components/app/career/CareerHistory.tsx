"use client";

import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import { useCareer } from "@/lib/context/CareerContext";

export default function CareerHistory() {
  const { history } = useCareer();
  const maxScore = Math.max(100, ...history.map((h) => h.score));
  const latest = history[0];
  const previous = history[1];
  const delta = latest && previous ? latest.score - previous.score : 0;

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <Card topBorderColor="var(--career-1)">
        <SectionHeader
          title="Analysis History"
          sub={`${history.length} analyses recorded`}
          action={
            latest && previous ? (
              <span style={{
                padding: "6px 14px", borderRadius: 99, fontSize: 12, fontWeight: 700,
                background: delta >= 0 ? "rgba(13,148,136,.12)" : "rgba(229,62,62,.1)",
                color: delta >= 0 ? "var(--career-1)" : "#c0392b",
              }}>
                {delta >= 0 ? "▲" : "▼"} {Math.abs(delta)} pts vs previous
              </span>
            ) : undefined
          }
        />

        {/* Simple trend bars */}
        <div style={{ display: "flex", alignItems: "flex-end", gap: 12, height: 120, marginBottom: 8 }}>
          {[...history].reverse().map((h) => (
            <div key={h.id} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--mute)" }}>{h.score}</span>
              <div style={{
                width: "100%", maxWidth: 60, height: `${(h.score / maxScore) * 90}px`,
                borderRadius: "10px 10px 4px 4px",
                background: "linear-gradient(180deg,var(--career-3),var(--career-1))",
                boxShadow: "var(--inset)",
              }} />
            </div>
          ))}
        </div>
      </Card>

      {/* History list */}
      <Card>
        <SectionHeader title="All Analyses" />
        <div style={{ display: "grid", gap: 10 }}>
          {history.map((h) => (
            <div key={h.id} style={{
              display: "flex", alignItems: "center", gap: 14, padding: "14px 16px",
              borderRadius: 16, background: "var(--pearl)", boxShadow: "var(--inset)", flexWrap: "wrap",
            }}>
              <div style={{
                width: 42, height: 42, borderRadius: 12, flexShrink: 0,
                display: "grid", placeItems: "center", fontWeight: 800, fontSize: 13,
                background: "linear-gradient(135deg,var(--career-3),var(--career-1))", color: "#fff",
              }}>
                {h.score}
              </div>
              <div style={{ flex: 1, minWidth: 140 }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: "var(--ink)" }}>{h.resumeName}</div>
                <div style={{ fontSize: 12, color: "var(--mute)" }}>{h.createdAt}</div>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <span style={{ padding: "4px 10px", borderRadius: 99, fontSize: 11, fontWeight: 600, background: "rgba(13,148,136,.1)", color: "var(--career-1)" }}>
                  {h.skillsFound} skills
                </span>
                <span style={{ padding: "4px 10px", borderRadius: 99, fontSize: 11, fontWeight: 600, background: "var(--lav)", color: "var(--violet)" }}>
                  Top: {h.topSkill}
                </span>
              </div>
            </div>
          ))}
          {history.length === 0 && <span style={{ fontSize: 14, color: "var(--mute)" }}>No analyses yet.</span>}
        </div>
      </Card>
    </div>
  );
}
