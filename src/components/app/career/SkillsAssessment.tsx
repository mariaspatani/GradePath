"use client";

import { useMemo, useState } from "react";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import EmptyState from "@/components/ui/EmptyState";
import { useAppMode } from "@/lib/context/AppModeContext";
import { useCareer } from "@/lib/context/CareerContext";
import type { SkillCategory } from "@/lib/careerAnalysis";

const CATEGORY_LABEL: Record<SkillCategory, string> = {
  technical: "Technical Skills",
  tool: "Tools & Platforms",
  soft: "Soft Skills",
};

interface CustomSkill {
  name: string;
  category: SkillCategory;
  level: number;
}

export default function SkillsAssessment() {
  const { mode } = useAppMode();
  const { analysis, assessments, saveSelfAssessment } = useCareer();

  const matched = useMemo(
    () => (analysis ? analysis.skills.filter((s) => s.inResume) : []),
    [analysis]
  );

  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [customSkills, setCustomSkills] = useState<CustomSkill[]>([]);
  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillCat, setNewSkillCat] = useState<SkillCategory>("technical");
  const [targetRole, setTargetRole] = useState(analysis?.targetRole ?? "");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const combinedSkills = useMemo(() => {
    const map = new Map<string, { name: string; category: SkillCategory; level: number; source: "resume" | "user" }>();
    for (const s of matched) {
      map.set(s.name.toLowerCase(), { name: s.name, category: s.category, level: s.level, source: "resume" });
    }
    for (const c of customSkills) {
      map.set(c.name.toLowerCase(), { ...c, source: "user" });
    }
    return Array.from(map.values());
  }, [matched, customSkills]);

  const byCategory = useMemo(() => {
    const groups: Record<SkillCategory, typeof combinedSkills> = { technical: [], tool: [], soft: [] };
    combinedSkills.forEach((s) => groups[s.category].push(s));
    return groups;
  }, [combinedSkills]);

  const assessed = combinedSkills.map((s) => ({ ...s, self: ratings[s.name] ?? s.level }));
  const focusAreas = assessed.filter((s) => s.self < 60).sort((a, b) => a.self - b.self).slice(0, 6);
  const strongest = [...assessed].sort((a, b) => b.self - a.self).slice(0, 6);
  const avg = assessed.length ? Math.round(assessed.reduce((a, s) => a + s.self, 0) / assessed.length) : 0;
  const missingSkills = analysis?.missingSkills ?? [];

  const addCustomSkill = () => {
    const clean = newSkillName.trim();
    if (!clean) return;
    if (combinedSkills.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
      setNewSkillName("");
      return;
    }
    setCustomSkills((prev) => [...prev, { name: clean, category: newSkillCat, level: 60 }]);
    setRatings((prev) => ({ ...prev, [clean]: 60 }));
    setNewSkillName("");
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveMsg(null);
    const res = await saveSelfAssessment({
      targetRole: targetRole.trim() || null,
      selfAssessedSkills: assessed.map((s) => ({
        name: s.name,
        category: s.category,
        level: s.self,
      })),
      notes: notes.trim() || null,
    });
    setSaving(false);
    if (res.success) {
      setSaveMsg({ ok: true, text: "Skills assessment saved to your history." });
    } else {
      setSaveMsg({ ok: false, text: res.error ?? "Could not save assessment." });
    }
  };

  if (!analysis && customSkills.length === 0) {
    return (
      <div style={{ display: "grid", gap: 18 }}>
        <Card>
          <EmptyState
            title="No resume skills analysed yet"
            message="Upload and analyse your resume first, or add your own skills below to start a self-assessment."
          />
        </Card>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <Card>
        <SectionHeader
          title="Skills Breakdown"
          sub={`${combinedSkills.length} skills (${matched.length} from resume, ${customSkills.length} added by you)`}
        />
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

        {/* Add user-entered skill */}
        <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--lav)", display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <input
            className="field"
            style={{ flex: 1, minWidth: 180 }}
            value={newSkillName}
            onChange={(e) => setNewSkillName(e.target.value)}
            placeholder="Add a skill you know (e.g. Kubernetes, Public Speaking)"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomSkill();
              }
            }}
          />
          <select
            className="field"
            style={{ width: 170 }}
            value={newSkillCat}
            onChange={(e) => setNewSkillCat(e.target.value as SkillCategory)}
          >
            <option value="technical">Technical Skill</option>
            <option value="tool">Tool / Platform</option>
            <option value="soft">Soft Skill</option>
          </select>
          <button type="button" className="btn-career" style={{ padding: "10px 18px", fontSize: 13 }} onClick={addCustomSkill}>
            + Add Skill
          </button>
        </div>
      </Card>

      {/* Self assessment */}
      <div className="sgrid2" style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 18 }}>
        <Card>
          <SectionHeader title="Self-Assessment" sub="Rate your confidence in each skill" />
          <div style={{ display: "grid", gap: 16 }}>
            {combinedSkills.map((s) => (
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

          {mode === "real" && (
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--lav)", display: "grid", gap: 10 }}>
              <input
                className="field"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="Target role (optional)"
              />
              <input
                className="field"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Assessment notes (optional)"
              />
              {saveMsg && (
                <div style={{
                  padding: "10px 12px", borderRadius: 12, fontSize: 12.5, fontWeight: 600,
                  background: saveMsg.ok ? "rgba(13,148,136,.1)" : "rgba(220,38,38,.09)",
                  color: saveMsg.ok ? "#0f766e" : "#b91c1c",
                }}>
                  {saveMsg.text}
                </div>
              )}
              <button
                type="button"
                className="btn-career"
                style={{ padding: "11px 20px", fontSize: 13.5, justifySelf: "start" }}
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? "Saving…" : "Save Skills Assessment"}
              </button>
            </div>
          )}
        </Card>

        <Card topBorderColor="var(--career-1)">
          <SectionHeader title="Assessment Summary" sub="Strengths, gaps &amp; recommended skills" />
          <div style={{ textAlign: "center", marginBottom: 18 }}>
            <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 40, color: "var(--career-1)", lineHeight: 1 }}>{avg}%</div>
            <div style={{ fontSize: 12, color: "var(--mute)" }}>average self-confidence</div>
          </div>

          <div style={{ fontSize: 12, fontWeight: 800, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 8 }}>Skill Gaps / Focus Areas</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
            {focusAreas.length === 0
              ? <span style={{ fontSize: 13, color: "var(--mute)" }}>No low-confidence areas — strong profile!</span>
              : focusAreas.map((s) => (
                <span key={s.name} style={{ padding: "5px 11px", borderRadius: 99, fontSize: 12, fontWeight: 600, background: "rgba(227,178,92,.16)", color: "#8a6118", border: "1px solid rgba(227,178,92,.35)" }}>
                  {s.name} · {s.self}%
                </span>
              ))}
          </div>

          <div style={{ fontSize: 12, fontWeight: 800, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 8 }}>Strengths</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
            {strongest.length === 0
              ? <span style={{ fontSize: 13, color: "var(--mute)" }}>—</span>
              : strongest.map((s) => (
                <span key={s.name} style={{ padding: "5px 11px", borderRadius: 99, fontSize: 12, fontWeight: 600, background: "rgba(13,148,136,.1)", color: "var(--career-1)", border: "1px solid rgba(13,148,136,.2)" }}>
                  {s.name} · {s.self}%
                </span>
              ))}
          </div>

          {missingSkills.length > 0 && (
            <>
              <div style={{ fontSize: 12, fontWeight: 800, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 8 }}>Recommended Skills to Learn</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {missingSkills.map((sk) => (
                  <span key={sk} style={{ padding: "5px 11px", borderRadius: 99, fontSize: 12, fontWeight: 600, background: "var(--lav)", color: "var(--violet)" }}>
                    + {sk}
                  </span>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>

      {assessments.length > 0 && (
        <Card>
          <SectionHeader title="Saved Assessment History" sub={`${assessments.length} recorded`} />
          <div style={{ display: "grid", gap: 8 }}>
            {assessments.slice(0, 5).map((a) => (
              <div key={a.id} style={{
                display: "flex", justifyContent: "space-between", padding: "10px 14px",
                borderRadius: 12, background: "var(--pearl)", fontSize: 13,
              }}>
                <span><b>{a.target_role ?? "General"}</b> · {a.created_at.slice(0, 10)}</span>
                {a.readiness_score != null && (
                  <span style={{ fontWeight: 700, color: "var(--career-1)" }}>{a.readiness_score}%</span>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      <style>{`
        @media (max-width: 980px) {
          .sgrid { grid-template-columns: 1fr !important; }
          .sgrid2 { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
