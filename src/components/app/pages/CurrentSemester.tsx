"use client";

import { useState } from "react";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import DemoBadge from "@/components/ui/DemoBadge";
import EmptyState from "@/components/ui/EmptyState";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import { useAppMode } from "@/lib/context/AppModeContext";
import type { CurrentSubject } from "@/lib/types";

function gradeFromMarks(internal: number | null, expected: number | null): string {
  if (internal === null || expected === null) return "—";
  const total = internal + expected; // out of 120 (50+70)
  const pct = total / 120;
  if (pct >= 0.9) return "S";
  if (pct >= 0.8) return "A+";
  if (pct >= 0.7) return "A";
  if (pct >= 0.6) return "B+";
  if (pct >= 0.5) return "B";
  if (pct >= 0.4) return "C";
  return "F";
}

function SubjectRow({ sub }: { sub: CurrentSubject }) {
  const [expanded, setExpanded] = useState(false);
  const predictedGrade = gradeFromMarks(sub.internalMark, sub.expectedExternal);

  const statCell = (label: string, val: string | number | null, max?: number) => (
    <div style={{ padding: "8px 12px", background: "var(--pearl)", borderRadius: 12, textAlign: "center", minWidth: 70 }}>
      <div style={{ fontSize: 11, color: "var(--mute)", fontWeight: 600 }}>{label}</div>
      <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 16, color: "var(--ink)", marginTop: 2 }}>
        {val ?? "—"}{max ? <span style={{ fontSize: 11, color: "var(--mute)" }}>/{max}</span> : null}
      </div>
    </div>
  );

  return (
    <div style={{ border: "1px solid rgba(230,224,245,.7)", borderRadius: 20, overflow: "hidden" }}>
      <button
        onClick={() => setExpanded((e) => !e)}
        style={{ display: "flex", width: "100%", alignItems: "center", gap: 14, padding: "14px 18px", background: "none", border: 0, cursor: "pointer", textAlign: "left" }}
      >
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: "var(--ink)" }}>{sub.name}</div>
          <div style={{ fontSize: 12, color: "var(--mute)", marginTop: 2 }}>{sub.code} · {sub.credits} cr · {sub.type}</div>
        </div>
        {sub.type === "theory" && (
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 11, color: "var(--mute)" }}>Predicted</div>
            <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 18, color: "var(--violet)" }}>{predictedGrade}</div>
          </div>
        )}
        <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="var(--mute)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
          style={{ transform: expanded ? "rotate(180deg)" : "none", transition: "transform .2s", flexShrink: 0 }}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {expanded && sub.type === "theory" && (
        <div style={{ borderTop: "1px solid var(--lav)", padding: "14px 18px", display: "flex", gap: 10, flexWrap: "wrap" }}>
          {statCell("Internal", sub.internalMark, 50)}
          {statCell("Assignment", sub.assignmentMark, 10)}
          {statCell("Series 1", sub.series1, 30)}
          {statCell("Series 2", sub.series2, 30)}
          {statCell("Exp. External", sub.expectedExternal, 70)}
          <div style={{ padding: "8px 12px", background: "var(--lav)", borderRadius: 12, textAlign: "center", minWidth: 70 }}>
            <div style={{ fontSize: 11, color: "var(--mute)", fontWeight: 600 }}>Predicted</div>
            <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 16, color: "var(--violet)", marginTop: 2 }}>{predictedGrade}</div>
          </div>
        </div>
      )}
      {expanded && sub.type !== "theory" && (
        <div style={{ borderTop: "1px solid var(--lav)", padding: "14px 18px" }}>
          <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>
            {sub.type === "lab" ? "Lab assessment marks will be entered during the lab exam." : "Project assessment criteria and marks will be updated at end of semester."}
          </p>
        </div>
      )}
    </div>
  );
}

export default function CurrentSemester() {
  const d = useAcademicData();
  const { mode } = useAppMode();

  const subjects = d.currentSubjects;
  const theoryCredits = subjects.filter((s) => s.type === "theory").reduce((a, s) => a + s.credits, 0);
  const labCredits = subjects.filter((s) => s.type === "lab").reduce((a, s) => a + s.credits, 0);
  const projCredits = subjects.filter((s) => s.type === "project").reduce((a, s) => a + s.credits, 0);

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Header banner */}
      <div style={{ borderRadius: 28, padding: "22px 26px", background: "linear-gradient(120deg,#cdd1ff,#ece3f7 55%,#f9dfe3)", boxShadow: "var(--raise)", border: "1px solid #fff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
          <div>
            <span style={{ display: "inline-block", padding: "4px 12px", borderRadius: 99, background: "rgba(255,255,255,.7)", fontSize: 12, fontWeight: 600, color: "var(--violet)", marginBottom: 8 }}>
              In Progress
            </span>
            <h2 style={{ fontFamily: "var(--font-manrope),sans-serif", fontSize: 24, fontWeight: 800, color: "var(--ink)", margin: 0 }}>
              {d.currentSemester != null ? `Semester ${d.currentSemester}` : "Current Semester"}
            </h2>
            <p style={{ margin: "4px 0 0", color: "#5a4f78", fontSize: 13 }}>
              {d.programme ?? "Programme not set"}{d.university ? ` · ${d.university.split(" (")[0]}` : ""}
            </p>
          </div>
          {subjects.length > 0 && (
            <div style={{ display: "flex", gap: 16 }}>
              {[{ l: "Theory", v: theoryCredits }, { l: "Lab", v: labCredits }, { l: "Project", v: projCredits }].map((r) => (
                <div key={r.l} style={{ textAlign: "center" }}>
                  <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 22, color: "var(--violet)" }}>{r.v}</div>
                  <div style={{ fontSize: 11, color: "#5a4f78" }}>{r.l} cr</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Subjects */}
      <Card>
        <SectionHeader title="Registered Subjects" action={mode === "demo" ? <DemoBadge /> : undefined} />
        {subjects.length === 0 ? (
          <EmptyState
            compact
            title="No current-semester subjects"
            message="No subjects are registered for your current semester yet. Add your current-semester subjects to plan and predict your grades."
          />
        ) : (
          <>
            <div style={{ display: "grid", gap: 10 }}>
              {subjects.map((s) => <SubjectRow key={s.code} sub={s} />)}
            </div>
            <p style={{ fontSize: 12, color: "var(--mute)", marginTop: 14 }}>
              Click a subject to expand assessment details. Predicted grade uses total (internal + expected external) ÷ 120.
            </p>
          </>
        )}
      </Card>
    </div>
  );
}
