"use client";

import { useMemo, useState } from "react";
import Card from "@/components/ui/Card";
import RingChart from "@/components/ui/RingChart";
import ProgressBar from "@/components/ui/ProgressBar";
import SectionHeader from "@/components/ui/SectionHeader";
import EmptyState from "@/components/ui/EmptyState";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import { computeTargetPlan } from "@/lib/academicPrediction";
import { fmt } from "@/lib/demoData";

const NA = "Not available";

export default function Planner() {
  const d = useAcademicData();

  const doneCredits = d.doneCredits;
  const donePoints = d.donePoints;
  const defaultFuture = d.remCredits;
  const defaultTarget = d.targetCgpa ?? 8.5;

  const [futureCredits, setFutureCredits] = useState<number>(defaultFuture);
  const [futureInput, setFutureInput] = useState<string>(String(defaultFuture));
  const [target, setTarget] = useState<number>(defaultTarget);
  const [inputVal, setInputVal] = useState<string>(String(defaultTarget));
  const compareTargets = [7.5, 8.0, 8.5, 9.0, 9.5];

  const plan = useMemo(
    () =>
      computeTargetPlan({
        targetCgpa: target,
        doneCredits,
        donePoints,
        currentSubjects: d.currentSubjects,
        futureCredits,
      }),
    [target, doneCredits, donePoints, d.currentSubjects, futureCredits]
  );

  const handleFuture = (v: string) => {
    setFutureInput(v);
    const n = parseFloat(v);
    if (!isNaN(n) && n >= 0) setFutureCredits(n);
  };

  const handleTarget = (v: string) => {
    setInputVal(v);
    const n = parseFloat(v);
    if (!isNaN(n) && n >= 0 && n <= 10) setTarget(n);
  };

  const currentPace = d.currentCgpa;
  const onTrack =
    plan.isAchievable &&
    plan.requiredSgpa != null &&
    currentPace != null &&
    plan.requiredSgpa <= currentPace;

  const statusColor = plan.isAlreadySecured
    ? "#3d7a5b"
    : !plan.isAchievable
    ? "#c0392b"
    : onTrack
    ? "#3d7a5b"
    : "var(--mute)";

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* ── Main planner card ── */}
      <Card>
        <SectionHeader
          title="CGPA Target Planner"
          sub="Estimate only · credit-weighted average · subject-wise required external marks"
        />

        {/* Stats row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginBottom: 24 }}>
          {[
            { label: "Current CGPA", val: currentPace != null ? fmt(currentPace) : NA, color: "var(--violet)", bg: "var(--lav)" },
            { label: "Completed credits", val: `${doneCredits}`, color: "var(--ink)", bg: "var(--pearl)" },
            { label: "Current sem credits", val: `${plan.currentSemCredits}`, color: "var(--ink)", bg: "var(--pearl)" },
            { label: "Total remaining", val: plan.totalRemainingCredits > 0 ? `${plan.totalRemainingCredits}` : NA, color: "var(--ink)", bg: "var(--pearl)" },
          ].map((r) => (
            <div key={r.label} style={{ padding: "12px 14px", borderRadius: 16, background: r.bg, border: "1px solid rgba(255,255,255,.7)" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".04em" }}>{r.label}</div>
              <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: r.val === NA ? 16 : 22, color: r.color, marginTop: 2 }}>{r.val}</div>
            </div>
          ))}
        </div>

        {/* Target CGPA input row */}
        <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 14, flexWrap: "wrap" }}>
          <label htmlFor="tg" style={{ fontWeight: 700, fontSize: 14, color: "var(--ink)", whiteSpace: "nowrap" }}>
            Target CGPA
          </label>
          <input
            id="tg" type="range" min={5} max={10} step={0.1} value={target}
            onChange={(e) => { setTarget(Number(e.target.value)); setInputVal(e.target.value); }}
            aria-label="Target CGPA slider"
            style={{ flex: 1, minWidth: 120 }}
          />
          <input
            type="number" min={5} max={10} step={0.1}
            value={inputVal}
            onChange={(e) => handleTarget(e.target.value)}
            style={{
              width: 72, padding: "6px 10px", borderRadius: 12,
              border: "1.5px solid var(--lav)", background: "#fff",
              fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800,
              fontSize: 16, color: "var(--violet)", textAlign: "center",
              boxShadow: "var(--inset)", outline: "none",
            }}
            aria-label="Target CGPA numeric input"
          />
        </div>

        {/* Future remaining credits input row */}
        <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 24, flexWrap: "wrap" }}>
          <label htmlFor="rem" style={{ fontWeight: 700, fontSize: 14, color: "var(--ink)", whiteSpace: "nowrap" }}>
            Future semesters credits
          </label>
          <input
            id="rem" type="number" min={0} step={1}
            value={futureInput}
            onChange={(e) => handleFuture(e.target.value)}
            style={{
              width: 100, padding: "6px 10px", borderRadius: 12,
              border: "1.5px solid var(--lav)", background: "#fff",
              fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800,
              fontSize: 16, color: "var(--violet)", textAlign: "center",
              boxShadow: "var(--inset)", outline: "none",
            }}
            aria-label="Future credits input"
          />
          <span style={{ fontSize: 12, color: "var(--mute)" }}>
            Credits in semesters <i>after</i> your current semester (0 if this is your final semester).
          </span>
        </div>

        {/* Result display */}
        <div style={{
          display: "flex", gap: 22, alignItems: "center", padding: "20px 22px",
          borderRadius: 20, background: "var(--pearl)", boxShadow: "var(--inset)", flexWrap: "wrap",
        }}>
          <RingChart
            progress={plan.requiredSgpa != null && plan.isAchievable ? Math.max(0, Math.min(plan.requiredSgpa / 10, 1)) : 0}
            color1={!plan.isAchievable ? "#E56B6B" : "var(--peri)"}
            color2={!plan.isAchievable ? "#C0392B" : "var(--rose)"}
            centerLabel={
              plan.requiredSgpa == null
                ? "—"
                : plan.isAchievable
                ? fmt(Math.max(0, plan.requiredSgpa))
                : "> 10.0"
            }
            centerSub="req SGPA"
            size={130}
          />
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ fontWeight: 800, fontSize: 18, color: statusColor, marginBottom: 6 }}>
              {plan.requiredSgpa == null
                ? "Missing credit data"
                : plan.isAlreadySecured
                ? "Target already secured!"
                : !plan.isAchievable
                ? "Target mathematically unreachable"
                : onTrack
                ? "On track to hit target!"
                : "Target is achievable"}
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--mute)", lineHeight: 1.65 }}>
              {plan.reason}
            </p>
            {!plan.isAchievable && plan.maxPossibleCgpa != null && (
              <button
                type="button"
                className="btn-soft"
                style={{ marginTop: 10, padding: "7px 14px", fontSize: 12 }}
                onClick={() => {
                  const safe = Math.floor(plan.maxPossibleCgpa! * 10) / 10;
                  setTarget(safe);
                  setInputVal(String(safe));
                }}
              >
                Use nearest realistic target ({fmt(Math.floor(plan.maxPossibleCgpa * 10) / 10)})
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* ── Subject-wise Required Marks ── */}
      <Card>
        <SectionHeader
          title="Subject-wise Required Marks"
          sub="Minimum grade and external exam marks needed in your current semester"
        />
        {plan.subjectRequirements.length === 0 ? (
          <EmptyState
            title="No current-semester subjects"
            message="Add your current semester subjects and internal marks in the Current Semester tab to see subject-wise external mark requirements."
          />
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {plan.subjectRequirements.map((r) => (
              <div key={r.code} style={{
                padding: "14px 18px", borderRadius: 18,
                background: "var(--pearl)", boxShadow: "var(--inset)",
                display: "grid", gap: 8,
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                  <div>
                    <span style={{ fontWeight: 800, fontSize: 14, color: "var(--ink)" }}>{r.code} · {r.name}</span>
                    <span style={{ fontSize: 12, color: "var(--mute)", marginLeft: 8 }}>{r.credits} credits</span>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ padding: "4px 10px", borderRadius: 99, fontSize: 11.5, fontWeight: 700, background: "var(--lav)", color: "var(--violet)" }}>
                      Target Grade: {r.requiredGrade} ({r.requiredGradePoint} GP)
                    </span>
                    <span style={{
                      padding: "4px 10px", borderRadius: 99, fontSize: 11.5, fontWeight: 700,
                      background: r.achievable ? "#dcefe5" : "#fde8e8",
                      color: r.achievable ? "#3d7a5b" : "#c0392b",
                    }}>
                      {r.requiredExternalMarks != null
                        ? `Need ${r.requiredExternalMarks}/${r.externalMax} External`
                        : "Internal marks needed"}
                    </span>
                  </div>
                </div>
                <div style={{ fontSize: 12.5, color: "var(--mute)", lineHeight: 1.5 }}>
                  {r.explanation}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* ── Academic Recommendations & Study Tips ── */}
      {plan.recommendations.length > 0 && (
        <Card topBorderColor="var(--acad-1)">
          <SectionHeader
            title="Academic Recommendations &amp; Study Tips"
            sub="Mathematically derived from your credit weights, internal marks, and grade boundaries"
          />
          <div style={{ display: "grid", gap: 12 }}>
            {plan.recommendations.map((rec, idx) => (
              <div key={idx} style={{
                padding: "14px 16px", borderRadius: 16,
                background: "var(--pearl)", border: "1px solid var(--lav)",
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4, gap: 8 }}>
                  <span style={{ fontWeight: 700, fontSize: 14, color: "var(--ink)" }}>{rec.title}</span>
                  <span style={{
                    padding: "2px 9px", borderRadius: 99, fontSize: 10.5, fontWeight: 700, textTransform: "uppercase",
                    background: rec.priority === "high" ? "#fde8e8" : rec.priority === "medium" ? "#fbebc8" : "var(--lav)",
                    color: rec.priority === "high" ? "#c0392b" : rec.priority === "medium" ? "#8a6118" : "var(--violet)",
                  }}>
                    {rec.priority}
                  </span>
                </div>
                <p style={{ margin: "0 0 4px", fontSize: 13, color: "var(--ink)", lineHeight: 1.55 }}>{rec.detail}</p>
                <div style={{ fontSize: 11.5, color: "var(--mute)" }}>Why: {rec.reason}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ── Alternative Target Scenarios ── */}
      <Card>
        <SectionHeader title="Compare Target Scenarios" sub="Average SGPA required across remaining credits" />
        {plan.totalRemainingCredits <= 0 ? (
          <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>
            Enter your remaining credits above to compare target CGPA scenarios.
          </p>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {compareTargets.map((t) => {
              const req = (t * (doneCredits + plan.totalRemainingCredits) - donePoints) / plan.totalRemainingCredits;
              const possible = req <= 10;
              return (
                <div key={t} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 14px", borderRadius: 14, background: "var(--pearl)", boxShadow: "var(--inset)" }}>
                  <span style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 15, color: "var(--ink)", width: 64 }}>
                    {fmt(t, 1)}
                  </span>
                  <div style={{ flex: 1 }}>
                    <ProgressBar value={possible ? Math.max(0, req / 10) : 1} color={possible ? "var(--peri)" : "#E56B6B"} height={8} animated={false} />
                  </div>
                  <span style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 14, color: possible ? "var(--violet)" : "#c0392b", width: 105, textAlign: "right" }}>
                    {req <= 0 ? "Secured" : possible ? `Req ${fmt(req)}` : "Impossible"}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
