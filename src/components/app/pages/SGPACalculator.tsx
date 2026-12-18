"use client";

import { useMemo, useState } from "react";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import ProgressBar from "@/components/ui/ProgressBar";
import EmptyState from "@/components/ui/EmptyState";
import DemoBadge from "@/components/ui/DemoBadge";
import { useAppMode } from "@/lib/context/AppModeContext";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import { predictSubjectOutcome } from "@/lib/academicPrediction";
import { GRADE_TABLE, GRADE_COLORS, fmt } from "@/lib/demoData";

interface SubjectEntry {
  id: string;
  code?: string;
  name: string;
  credits: number;
  grade: string;
}

const GRADES = Object.keys(GRADE_TABLE);

const DEMO_DEFAULT_SUBJECTS: SubjectEntry[] = [
  { id: "demo-1", name: "Subject 1", credits: 4, grade: "A" },
  { id: "demo-2", name: "Subject 2", credits: 4, grade: "B+" },
  { id: "demo-3", name: "Subject 3", credits: 3, grade: "A+" },
  { id: "demo-4", name: "Lab 1", credits: 2, grade: "S" },
];

export default function SGPACalculator() {
  const { mode } = useAppMode();
  const d = useAcademicData();
  const isDemo = mode === "demo";

  // In Real Mode, derive initial rows from the student's actual current-semester subjects
  const realInitialSubjects = useMemo<SubjectEntry[]>(() => {
    if (isDemo) return DEMO_DEFAULT_SUBJECTS;
    return d.currentSubjects.map((s, idx) => {
      const pred = predictSubjectOutcome(s);
      return {
        id: s.id ?? `real-${s.code}-${idx}`,
        code: s.code,
        name: s.name,
        credits: s.credits,
        grade: pred?.predictedGrade ?? "A",
      };
    });
  }, [isDemo, d.currentSubjects]);

  const [overrides, setOverrides] = useState<Record<string, Partial<SubjectEntry>>>({});
  const [extraRows, setExtraRows] = useState<SubjectEntry[]>([]);
  const [removedIds, setRemovedIds] = useState<Set<string>>(() => new Set());

  const subjects = useMemo(() => {
    const base = realInitialSubjects
      .filter((s) => !removedIds.has(s.id))
      .map((s) => ({ ...s, ...(overrides[s.id] ?? {}) }));
    return [...base, ...extraRows];
  }, [realInitialSubjects, overrides, extraRows, removedIds]);

  const update = (id: string, field: keyof SubjectEntry, value: string | number) => {
    if (extraRows.some((r) => r.id === id)) {
      setExtraRows((prev) =>
        prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
      );
      return;
    }
    setOverrides((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? {}), [field]: value },
    }));
  };

  const addRow = () => {
    const newId = `custom-${Date.now()}`;
    setExtraRows((prev) => [
      ...prev,
      { id: newId, code: "", name: "", credits: 0, grade: "A" },
    ]);
  };

  const remove = (id: string) => {
    if (extraRows.some((r) => r.id === id)) {
      setExtraRows((prev) => prev.filter((r) => r.id !== id));
      return;
    }
    setRemovedIds((prev) => new Set([...prev, id]));
  };

  const totalCredits = subjects.reduce((a, s) => a + (Number(s.credits) || 0), 0);
  const totalPoints = subjects.reduce(
    (a, s) => a + (GRADE_TABLE[s.grade] ?? 0) * (Number(s.credits) || 0),
    0
  );
  const sgpa = totalCredits > 0 ? totalPoints / totalCredits : 0;

  const projectedCgpa =
    !isDemo && d.doneCredits + totalCredits > 0
      ? (d.donePoints + totalPoints) / (d.doneCredits + totalCredits)
      : null;

  if (!isDemo && subjects.length === 0) {
    return (
      <Card>
        <EmptyState
          title="No current-semester subjects found"
          message="Add your current-semester subjects in the Current Semester tab (or click below to add subjects manually with their exact credits) to calculate your estimated SGPA."
          action={
            <button type="button" onClick={addRow} className="btn" style={{ padding: "10px 20px", fontSize: 13.5 }}>
              + Add Subject Manually
            </button>
          }
        />
      </Card>
    );
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Result banner */}
      <div style={{ borderRadius: 28, padding: "22px 28px", background: "linear-gradient(120deg,#cdd1ff,#ece3f7 55%,#f9dfe3)", boxShadow: "var(--raise)", border: "1px solid #fff", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
        <div>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "4px 12px", borderRadius: 99, background: "rgba(255,255,255,.7)", fontSize: 12, fontWeight: 600, color: "var(--violet)", marginBottom: 8 }}>
            {isDemo ? "Live calculation" : `Estimated SGPA · Semester ${d.currentSemester ?? "Current"} (Not verified)`}
            {isDemo && <DemoBadge />}
          </span>
          <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: "clamp(44px,8vw,80px)", lineHeight: 1, letterSpacing: "-0.04em", color: "var(--violet)" }}>
            {fmt(sgpa)}
          </div>
          <div style={{ fontSize: 14, color: "#5a4f78", marginTop: 4 }}>
            Calculated Estimated SGPA
            {projectedCgpa != null && ` · Projected CGPA: ${fmt(projectedCgpa)}`}
          </div>
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 28, color: "var(--ink)" }}>{totalCredits}</div>
            <div style={{ fontSize: 12, color: "#5a4f78" }}>Total credits</div>
          </div>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 28, color: "var(--ink)" }}>{subjects.length}</div>
            <div style={{ fontSize: 12, color: "#5a4f78" }}>Subjects</div>
          </div>
        </div>
      </div>

      {/* Entry table */}
      <Card>
        <SectionHeader
          title={isDemo ? "Subject Marks Entry" : `Semester ${d.currentSemester ?? ""} Subjects & Grades`}
          sub={isDemo ? undefined : "Loaded from your current-semester subjects and curriculum credits"}
          action={
            <button onClick={addRow} className="btn" style={{ padding: "8px 16px", fontSize: 13 }}>+ Add subject</button>
          }
        />

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr>
                {["Subject", "Credits", "Grade", "Grade points", ""].map((h) => (
                  <th key={h} style={{ textAlign: "left", padding: "6px 10px", fontSize: 11, fontWeight: 700, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".04em", borderBottom: "1px solid var(--lav)" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {subjects.map((s) => {
                const gp = GRADE_TABLE[s.grade] ?? 0;
                return (
                  <tr key={s.id} style={{ borderTop: "1px solid rgba(230,224,245,.4)" }}>
                    <td style={{ padding: "8px 10px" }}>
                      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                        {s.code && (
                          <span style={{ fontSize: 11, fontWeight: 700, color: "var(--violet)", background: "var(--lav)", padding: "3px 8px", borderRadius: 8, whiteSpace: "nowrap" }}>
                            {s.code}
                          </span>
                        )}
                        <input
                          value={s.name}
                          placeholder="Subject name"
                          onChange={(e) => update(s.id, "name", e.target.value)}
                          style={{ border: "1px solid var(--lav)", borderRadius: 10, padding: "6px 10px", fontSize: 13, color: "var(--ink)", background: "#fff", width: "100%", outline: "none" }}
                        />
                      </div>
                    </td>
                    <td style={{ padding: "8px 10px" }}>
                      <input
                        type="number"
                        min={0}
                        max={12}
                        step={0.5}
                        value={s.credits || ""}
                        placeholder="Cr"
                        onChange={(e) => update(s.id, "credits", Number(e.target.value))}
                        style={{
                          border: `1px solid ${s.credits > 0 ? "var(--lav)" : "#c0392b"}`,
                          borderRadius: 10, padding: "6px 10px", fontSize: 13,
                          color: "var(--ink)", background: "#fff", width: 70, outline: "none", textAlign: "center",
                        }}
                      />
                    </td>
                    <td style={{ padding: "8px 10px" }}>
                      <select
                        value={s.grade}
                        onChange={(e) => update(s.id, "grade", e.target.value)}
                        style={{ border: "1px solid var(--lav)", borderRadius: 10, padding: "6px 10px", fontSize: 13, color: GRADE_COLORS[s.grade] ?? "var(--ink)", background: "#fff", fontWeight: 700, outline: "none" }}
                      >
                        {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </td>
                    <td style={{ padding: "8px 10px", fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 16, color: GRADE_COLORS[s.grade] ?? "var(--ink)" }}>
                      {gp}
                    </td>
                    <td style={{ padding: "8px 10px" }}>
                      <button onClick={() => remove(s.id)} style={{ background: "none", border: 0, color: "#E7A9B8", cursor: "pointer", fontSize: 16, padding: "0 4px" }} aria-label="Remove subject">
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Credit breakdown */}
        <div style={{ marginTop: 18, padding: "14px 16px", borderRadius: 16, background: "var(--pearl)", boxShadow: "var(--inset)" }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--mute)", marginBottom: 10, textTransform: "uppercase", letterSpacing: ".04em" }}>Credit breakdown</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {subjects.map((s) => {
              const gp = GRADE_TABLE[s.grade] ?? 0;
              return (
                <div key={s.id} style={{ padding: "6px 12px", borderRadius: 12, background: `${GRADE_COLORS[s.grade] ?? "#aaa"}18`, border: `1px solid ${GRADE_COLORS[s.grade] ?? "#aaa"}44`, fontSize: 12 }}>
                  <span style={{ fontWeight: 700, color: "var(--ink)" }}>{s.code ? `${s.code} · ` : ""}{s.name || "Untitled"}</span>
                  <span style={{ color: "var(--mute)" }}> · {s.credits} cr · {gp} GP</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* SGPA progress */}
        <div style={{ marginTop: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--mute)", marginBottom: 5 }}>
            <span>Estimated SGPA</span><span style={{ fontWeight: 700, color: "var(--violet)" }}>{fmt(sgpa)} / 10</span>
          </div>
          <ProgressBar value={sgpa / 10} color="var(--peri)" height={12} />
        </div>

        <p style={{ fontSize: 12, color: "var(--mute)", marginTop: 12 }}>
          SGPA = Σ(Credit × Grade Point) ÷ Σ(Credits). Estimates are provisional until official university results are verified.
        </p>
      </Card>
    </div>
  );
}
