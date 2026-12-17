"use client";

import { useMemo, useState } from "react";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import { useCareer } from "@/lib/context/CareerContext";
import type { SkillCategory } from "@/lib/careerAnalysis";

const CATEGORY_LABEL: Record<SkillCategory, string> = {
  technical: "Technical Skills",
  tool: "Tools & Platforms",
  soft: "Soft Skills",
};

export default function SkillsAssessment() {
  const { analysis } = useCareer();
  const matched = useMemo(() => analysis.skills.filter((s) => s.inResume), [analysis]);

  // Self-assessment defaults to the detected resume level.
  const [ratings, setRatings] = useState<Record<string, number>>(
    () => Object.fromEntries(matched.map((s) => [s.name, s.level]))
  );

  const byCategory = useMemo(() => {
    const groups: Record<SkillCategory, typeof matched> = { technical: [], tool: [], soft: [] };
    matched.forEach((s) => groups[s.category].push(s));
    return groups;
  }, [matched]);

  const assessed = matched.map((s) => ({ ...s, self: ratings[s.name] ?? s.level }));
  const focusAreas = assessed.filter((s) => s.self < 60).sort((a, b) => a.self - b.self).slice(0, 5);
  const strongest = [...assessed].sort((a, b) => b.self - a.self).slice(0, 4);
  const avg = assessed.length ? Math.round(assessed.reduce((a, s) => a + s.self, 0) / assessed.length) : 0;

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <Card>
        <SectionHeader title="Extracted Skills" sub={`${matched.length} skills detected across your resume`} />
        {matched.length === 0 ? (
          <p style={{ fontSize: 14, color: "var(--mute)" }}>No skills detected. Analyse a resume in the Resume Analyser tab first.</p>
        ) : (
          <div className="sgrid" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 18 }}>
            {(Object.keys(byCategory) as SkillCategory[]).map((cat) => (
              <div key={cat}>
                <div style={{ fontSize: 12, fontWeight: 800, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 12 }}>
                  {CATEGORY_LABEL[cat]}
                </div>
                <div style={{ display: "grid", gap: 12 }}>
                  {byCategory[cat].length === 0 && <span style={{ fontSize: 12, color: "var(--mute)" }}>None detected.</span>}
                  {byCategory[cat].map((s) => (
                    <div key={s.name}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 4 }}>
                        <span>{s.name}</span><span style={{ color: "var(--career-1)" }}>{s.level}%</span>
                      </div>
                      <div style={{ height: 7, borderRadius: 6, background: "var(--lav)", overflow: "hidden" }}>
                        <div style={{ width: `${s.level}%`, height: "100%", borderRadius: 6, background: "linear-gradient(90deg,var(--career-3),var(--career-1))" }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Self assessment */}
      <div className="sgrid2" style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 18 }}>
        <Card>
          <SectionHeader title="Self-Assessment" sub="Rate yourself — we'll highlight gaps between detection and confidence" />
          {matched.length === 0 ? (
            <p style={{ fontSize: 14, color: "var(--mute)" }}>Add skills to assess them.</p>
          ) : (
            <div style={{ display: "grid", gap: 16 }}>
              {matched.map((s) => (
                <div key={s.name}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 600, color: "var(--ink)", marginBottom: 6 }}>
                    <span>{s.name}</span>
                    <span style={{ color: "var(--career-1)" }}>{ratings[s.name] ?? s.level}%</span>
                  </div>
                  <input
                    type="range" min={0} max={100} value={ratings[s.name] ?? s.level}
                    onChange={(e) => setRatings((prev) => ({ ...prev, [s.name]: Number(e.target.value) }))}
                    aria-label={`Rate ${s.name}`}
                  />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card topBorderColor="var(--career-1)">
          <SectionHeader title="Assessment Summary" sub="Based on your ratings" />
          <div style={{ textAlign: "center", marginBottom: 18 }}>
            <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 40, color: "var(--career-1)", lineHeight: 1 }}>{avg}%</div>
            <div style={{ fontSize: 12, color: "var(--mute)" }}>average self-confidence</div>
          </div>

          <div style={{ fontSize: 12, fontWeight: 800, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 8 }}>Focus areas</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
            {focusAreas.length === 0
              ? <span style={{ fontSize: 13, color: "var(--mute)" }}>No weak areas — strong profile!</span>
              : focusAreas.map((s) => (
                <span key={s.name} style={{ padding: "5px 11px", borderRadius: 99, fontSize: 12, fontWeight: 600, background: "rgba(227,178,92,.16)", color: "#8a6118", border: "1px solid rgba(227,178,92,.35)" }}>
                  {s.name} · {s.self}%
                </span>
              ))}
          </div>

          <div style={{ fontSize: 12, fontWeight: 800, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 8 }}>Strengths</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {strongest.length === 0
              ? <span style={{ fontSize: 13, color: "var(--mute)" }}>—</span>
              : strongest.map((s) => (
                <span key={s.name} style={{ padding: "5px 11px", borderRadius: 99, fontSize: 12, fontWeight: 600, background: "rgba(13,148,136,.1)", color: "var(--career-1)", border: "1px solid rgba(13,148,136,.2)" }}>
                  {s.name} · {s.self}%
                </span>
              ))}
          </div>
        </Card>
      </div>

      <style>{`
        @media (max-width: 980px) {
          .sgrid { grid-template-columns: 1fr !important; }
          .sgrid2 { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
