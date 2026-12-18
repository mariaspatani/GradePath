"use client";

import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import EmptyState from "@/components/ui/EmptyState";
import { useCareer } from "@/lib/context/CareerContext";
import type { Suggestion } from "@/lib/careerAnalysis";

const SEVERITY: Record<Suggestion["severity"], { label: string; bg: string; fg: string; border: string }> = {
  high:   { label: "High priority", bg: "rgba(229,62,62,.1)",  fg: "#c0392b", border: "rgba(229,62,62,.3)" },
  medium: { label: "Medium",        bg: "rgba(227,178,92,.16)", fg: "#8a6118", border: "rgba(227,178,92,.35)" },
  low:    { label: "Nice to have",  bg: "rgba(127,175,150,.16)", fg: "#3d7a5b", border: "rgba(127,175,150,.35)" },
};

const ORDER: Suggestion["severity"][] = ["high", "medium", "low"];

export default function ImprovementSuggestions() {
  const { analysis } = useCareer();

  if (!analysis) {
    return (
      <Card>
        <EmptyState
          title="No improvement suggestions yet"
          message="Analyse your resume in the Resume Analyser tab to receive personalized, actionable suggestions."
        />
      </Card>
    );
  }

  const grouped = ORDER.map((sev) => ({ sev, items: analysis.suggestions.filter((s) => s.severity === sev) }));
  const total = analysis.suggestions.length;

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <Card topBorderColor="var(--career-1)">
        <SectionHeader
          title="Resume Improvement Suggestions"
          sub={total === 0 ? "No improvements needed — excellent work!" : `${total} actionable ${total === 1 ? "tip" : "tips"} to strengthen your resume`}
        />
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {ORDER.map((sev) => {
            const count = analysis.suggestions.filter((s) => s.severity === sev).length;
            const st = SEVERITY[sev];
            return (
              <span key={sev} style={{
                padding: "6px 14px", borderRadius: 99, fontSize: 12, fontWeight: 700,
                background: st.bg, color: st.fg, border: `1px solid ${st.border}`,
              }}>
                {st.label}: {count}
              </span>
            );
          })}
        </div>
      </Card>

      {grouped.map(({ sev, items }) =>
        items.length === 0 ? null : (
          <div key={sev} style={{ display: "grid", gap: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".06em" }}>
              {SEVERITY[sev].label}
            </div>
            {items.map((s) => (
              <Card key={s.id} style={{ padding: 20 }}>
                <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                  <span style={{
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                    width: 34, height: 34, borderRadius: 10, flexShrink: 0, fontSize: 16,
                    background: SEVERITY[sev].bg, border: `1px solid ${SEVERITY[sev].border}`,
                  }}>
                    {sev === "high" ? "🔥" : sev === "medium" ? "⚡" : "💡"}
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15, color: "var(--ink)", marginBottom: 4 }}>{s.title}</div>
                    <p style={{ margin: 0, fontSize: 14, color: "var(--mute)", lineHeight: 1.6 }}>{s.detail}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )
      )}

      {total === 0 && (
        <Card>
          <p style={{ margin: 0, fontSize: 14, color: "var(--mute)" }}>
            Your resume covers all the key sections and reads well. Keep it updated as you build more projects.
          </p>
        </Card>
      )}
    </div>
  );
}
