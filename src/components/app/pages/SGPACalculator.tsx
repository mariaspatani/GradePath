"use client";

import { useMemo, useState } from "react";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import ProgressBar from "@/components/ui/ProgressBar";
import EmptyState from "@/components/ui/EmptyState";
import DemoBadge from "@/components/ui/DemoBadge";
import { useAppMode } from "@/lib/context/AppModeContext";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import {
  DEFAULT_GRADE_BOUNDARIES,
  predictSemesterSgpa,
} from "@/lib/academicPrediction";
import { GRADE_TABLE, GRADE_COLORS, fmt } from "@/lib/demoData";
import type { CurrentSubject } from "@/lib/types";

interface DemoSubjectEntry {
  id: string;
  name: string;
  credits: number;
  grade: string;
}

const GRADES = Object.keys(GRADE_TABLE);

const DEMO_DEFAULT_SUBJECTS: DemoSubjectEntry[] = [
  { id: "demo-1", name: "Subject 1", credits: 4, grade: "A" },
  { id: "demo-2", name: "Subject 2", credits: 4, grade: "B+" },
  { id: "demo-3", name: "Subject 3", credits: 3, grade: "A+" },
  { id: "demo-4", name: "Lab 1", credits: 2, grade: "S" },
];

function DemoSGPACalculator() {
  const [subjects, setSubjects] = useState<DemoSubjectEntry[]>(DEMO_DEFAULT_SUBJECTS);

  const update = (id: string, field: keyof DemoSubjectEntry, value: string | number) =>
    setSubjects((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));

  const addRow = () => {
    setSubjects((prev) => [
      ...prev,
      { id: `demo-${Date.now()}`, name: `Subject ${prev.length + 1}`, credits: 3, grade: "A" },
    ]);
  };

  const remove = (id: string) => setSubjects((prev) => prev.filter((s) => s.id !== id));

  const totalCredits = subjects.reduce((a, s) => a + (Number(s.credits) || 0), 0);
  const totalPoints = subjects.reduce(
    (a, s) => a + (GRADE_TABLE[s.grade] ?? 0) * (Number(s.credits) || 0),
    0
  );
  const sgpa = totalCredits > 0 ? totalPoints / totalCredits : 0;

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{ borderRadius: 28, padding: "22px 28px", background: "linear-gradient(120deg,#cdd1ff,#ece3f7 55%,#f9dfe3)", boxShadow: "var(--raise)", border: "1px solid #fff", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
        <div>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "4px 12px", borderRadius: 99, background: "rgba(255,255,255,.7)", fontSize: 12, fontWeight: 600, color: "var(--violet)", marginBottom: 8 }}>
            Live calculation <DemoBadge />
          </span>
          <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: "clamp(44px,8vw,80px)", lineHeight: 1, letterSpacing: "-0.04em", color: "var(--violet)" }}>
            {fmt(sgpa)}
          </div>
          <div style={{ fontSize: 14, color: "#5a4f78", marginTop: 4 }}>Demo SGPA</div>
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

      <Card>
        <SectionHeader title="Subject Marks Entry" action={<button onClick={addRow} className="btn" style={{ padding: "8px 16px", fontSize: 13 }}>+ Add subject</button>} />
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr>
                {["Subject name", "Credits", "Grade", "Grade points", ""].map((h) => (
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
                      <input value={s.name} onChange={(e) => update(s.id, "name", e.target.value)}
                        style={{ border: "1px solid var(--lav)", borderRadius: 10, padding: "6px 10px", fontSize: 13, color: "var(--ink)", background: "#fff", width: "100%", outline: "none" }} />
                    </td>
                    <td style={{ padding: "8px 10px" }}>
                      <input type="number" min={1} max={6} value={s.credits}
                        onChange={(e) => update(s.id, "credits", Number(e.target.value))}
                        style={{ border: "1px solid var(--lav)", borderRadius: 10, padding: "6px 10px", fontSize: 13, color: "var(--ink)", background: "#fff", width: 70, outline: "none", textAlign: "center" }} />
                    </td>
                    <td style={{ padding: "8px 10px" }}>
                      <select value={s.grade} onChange={(e) => update(s.id, "grade", e.target.value)}
                        style={{ border: "1px solid var(--lav)", borderRadius: 10, padding: "6px 10px", fontSize: 13, color: GRADE_COLORS[s.grade] ?? "var(--ink)", background: "#fff", fontWeight: 700, outline: "none" }}>
                        {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </td>
                    <td style={{ padding: "8px 10px", fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 16, color: GRADE_COLORS[s.grade] ?? "var(--ink)" }}>{gp}</td>
                    <td style={{ padding: "8px 10px" }}>
                      {subjects.length > 1 && (
                        <button onClick={() => remove(s.id)} style={{ background: "none", border: 0, color: "#E7A9B8", cursor: "pointer", fontSize: 16, padding: "0 4px" }}>✕</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export default function SGPACalculator() {
  const { mode } = useAppMode();
  const d = useAcademicData();

  // Local overrides for immediate what-if recalculation of external & internal marks
  const [extOverrides, setExtOverrides] = useState<Record<string, number | null>>({});
  const [intOverrides, setIntOverrides] = useState<Record<string, number | null>>({});

  const effectiveSubjects = useMemo<CurrentSubject[]>(() => {
    return d.currentSubjects.map((s) => ({
      ...s,
      expectedExternal: s.code in extOverrides ? extOverrides[s.code] : s.expectedExternal,
      internalMark: s.code in intOverrides ? intOverrides[s.code] : s.internalMark,
    }));
  }, [d.currentSubjects, extOverrides, intOverrides]);

  const result = useMemo(
    () => predictSemesterSgpa(effectiveSubjects, DEFAULT_GRADE_BOUNDARIES),
    [effectiveSubjects]
  );

  if (mode === "demo") {
    return <DemoSGPACalculator />;
  }

  if (d.currentSemester == null) {
    return (
      <Card>
        <EmptyState
          title="Current semester not configured"
          message="Configure your Academic Profile and current semester first so GradePath can load your curriculum subjects and assessment records."
        />
      </Card>
    );
  }

  if (effectiveSubjects.length === 0) {
    return (
      <Card>
        <EmptyState
          title={`No subjects loaded for Semester ${d.currentSemester}`}
          message="Add subjects or upload your internal marksheet in the Current Semester tab. GradePath never invents placeholder subjects or default grades."
        />
      </Card>
    );
  }

  const unconfirmedCredits = result.evaluations.some((e) => !e.creditsConfirmed || e.credits <= 0);
  const projectedCgpa =
    result.sgpa != null && d.doneCredits + result.totalCredits > 0
      ? (d.donePoints + result.sgpa * result.totalCredits) /
        (d.doneCredits + result.totalCredits)
      : null;

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Distinction banner: Verified vs Predicted SGPA vs Projected CGPA */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
        <div style={{ borderRadius: 24, padding: "20px 22px", background: "linear-gradient(120deg,#cdd1ff,#ece3f7 55%,#f9dfe3)", boxShadow: "var(--raise)", border: "1px solid #fff" }}>
          <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 99, background: "rgba(255,255,255,.75)", fontSize: 11, fontWeight: 700, color: "var(--violet)", marginBottom: 8 }}>
            Predicted SGPA · Estimate Only
          </span>
          <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: result.sgpa != null ? 40 : 22, lineHeight: 1.1, color: "var(--violet)" }}>
            {result.sgpa != null ? fmt(result.sgpa) : "Insufficient data"}
          </div>
          <div style={{ fontSize: 12, color: "#5a4f78", marginTop: 6 }}>
            {result.isComplete
              ? `Semester ${d.currentSemester} (${result.totalCredits} credits)`
              : `${result.predictedCount}/${result.totalSubjects} subjects have complete internal + expected external marks`}
          </div>
        </div>

        <div style={{ borderRadius: 24, padding: "20px 22px", background: "var(--pearl)", boxShadow: "var(--raise)", border: "1px solid #fff" }}>
          <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 99, background: "#dcefe5", fontSize: 11, fontWeight: 700, color: "#3d7a5b", marginBottom: 8 }}>
            Verified Previous CGPA
          </span>
          <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: d.currentCgpa != null ? 40 : 22, lineHeight: 1.1, color: "#3d7a5b" }}>
            {d.currentCgpa != null ? fmt(d.currentCgpa) : "Not available"}
          </div>
          <div style={{ fontSize: 12, color: "var(--mute)", marginTop: 6 }}>
            {d.semesters.length > 0
              ? `Verified across Semesters 1–${d.semesters[d.semesters.length - 1].sem} (${d.doneCredits} cr)`
              : "No verified previous semesters yet"}
          </div>
        </div>

        <div style={{ borderRadius: 24, padding: "20px 22px", background: "var(--pearl)", boxShadow: "var(--raise)", border: "1px solid #fff" }}>
          <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 99, background: "var(--lav)", fontSize: 11, fontWeight: 700, color: "var(--violet)", marginBottom: 8 }}>
            Projected CGPA · Estimate Only
          </span>
          <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: projectedCgpa != null ? 40 : 22, lineHeight: 1.1, color: "var(--ink)" }}>
            {projectedCgpa != null ? fmt(projectedCgpa) : "Insufficient data"}
          </div>
          <div style={{ fontSize: 12, color: "var(--mute)", marginTop: 6 }}>
            {projectedCgpa != null
              ? `Combines ${d.doneCredits} verified cr + ${result.totalCredits} current cr`
              : "Enter expected external & internal marks for all subjects"}
          </div>
        </div>
      </div>

      {unconfirmedCredits && (
        <div style={{
          padding: "12px 16px", borderRadius: 14, fontSize: 13, fontWeight: 600,
          background: "#fef3c7", color: "#92400e", border: "1px solid rgba(217,119,6,.3)",
        }}>
          Some subjects do not have curriculum-verified credits yet. Please confirm their exact credits in Current Semester before relying on the SGPA total.
        </div>
      )}

      {/* Subject-wise breakdown */}
      <Card>
        <SectionHeader
          title={`Semester ${d.currentSemester} — Subject-wise Prediction Breakdown`}
          sub="Enter expected external marks per subject to calculate predicted grades, grade points, and SGPA immediately"
        />

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr>
                {[
                  "Subject",
                  "Credits",
                  "Internal (Obt / Max)",
                  "Exp. External",
                  "Exp. Total",
                  "Predicted Grade",
                  "Grade Point",
                ].map((h) => (
                  <th
                    key={h}
                    style={{
                      textAlign: "left",
                      padding: "8px 10px",
                      fontSize: 11,
                      fontWeight: 700,
                      color: "var(--mute)",
                      textTransform: "uppercase",
                      letterSpacing: ".04em",
                      borderBottom: "1px solid var(--lav)",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.evaluations.map((ev) => {
                const sub = effectiveSubjects.find((s) => s.code === ev.code);
                const gColor = ev.predictedGrade
                  ? GRADE_COLORS[ev.predictedGrade] ?? "var(--violet)"
                  : "#92400e";

                return (
                  <tr key={ev.code} style={{ borderTop: "1px solid rgba(230,224,245,.4)" }}>
                    <td style={{ padding: "10px 10px" }}>
                      <div style={{ fontWeight: 700, color: "var(--ink)" }}>{ev.name}</div>
                      <div style={{ fontSize: 11.5, color: "var(--mute)" }}>{ev.code}</div>
                    </td>
                    <td style={{ padding: "10px 10px" }}>
                      <div style={{ fontWeight: 700, color: ev.credits > 0 ? "var(--ink)" : "#c0392b" }}>
                        {ev.credits > 0 ? ev.credits : "Unconfirmed"}
                      </div>
                      <div style={{ fontSize: 10.5, color: ev.creditSource === "curriculum" ? "#3d7a5b" : "#92400e" }}>
                        {ev.creditSource === "curriculum" ? "Curriculum" : "Confirm"}
                      </div>
                    </td>
                    <td style={{ padding: "10px 10px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <input
                          type="number"
                          min={0}
                          max={ev.internalMax}
                          step="0.5"
                          placeholder="Pending"
                          value={
                            sub?.code && sub.code in intOverrides
                              ? intOverrides[sub.code] ?? ""
                              : ev.internalObtained ?? ""
                          }
                          onChange={(e) => {
                            const val = e.target.value === "" ? null : Number(e.target.value);
                            setIntOverrides((prev) => ({ ...prev, [ev.code]: val }));
                          }}
                          style={{
                            width: 68, padding: "5px 8px", borderRadius: 10,
                            border: "1px solid var(--lav)", background: "#fff", fontSize: 12.5, fontWeight: 700,
                          }}
                        />
                        <span style={{ fontSize: 11.5, color: "var(--mute)" }}>/ {ev.internalMax}</span>
                      </div>
                      {ev.internalProvisional && (
                        <div style={{ fontSize: 10, color: "#92400e", marginTop: 2 }}>Provisional from components</div>
                      )}
                    </td>
                    <td style={{ padding: "10px 10px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <input
                          type="number"
                          min={0}
                          max={ev.externalMax}
                          step="1"
                          placeholder="Enter"
                          value={ev.expectedExternal ?? ""}
                          onChange={(e) => {
                            const val = e.target.value === "" ? null : Number(e.target.value);
                            setExtOverrides((prev) => ({ ...prev, [ev.code]: val }));
                          }}
                          style={{
                            width: 72, padding: "5px 8px", borderRadius: 10,
                            border: "1px solid var(--lav)", background: "#fff", fontSize: 12.5, fontWeight: 700,
                          }}
                        />
                        <span style={{ fontSize: 11.5, color: "var(--mute)" }}>/ {ev.externalMax}</span>
                      </div>
                    </td>
                    <td style={{ padding: "10px 10px", fontWeight: 700, color: "var(--ink)" }}>
                      {ev.totalObtained != null ? `${ev.totalObtained} / ${ev.totalMax}` : "—"}
                    </td>
                    <td style={{ padding: "10px 10px" }}>
                      {ev.predictedGrade ? (
                        <span style={{
                          display: "inline-block", padding: "3px 10px", borderRadius: 99, fontSize: 12, fontWeight: 700,
                          background: `${gColor}1a`, color: gColor, border: `1px solid ${gColor}44`,
                        }}>
                          {ev.predictedGrade}
                        </span>
                      ) : (
                        <span style={{
                          display: "inline-block", padding: "3px 10px", borderRadius: 99, fontSize: 11, fontWeight: 700,
                          background: "#fef3c7", color: "#92400e",
                        }}>
                          {ev.statusLabel}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: "10px 10px", fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 16, color: gColor }}>
                      {ev.predictedGradePoint != null ? ev.predictedGradePoint : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* SGPA progress */}
        <div style={{ marginTop: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--mute)", marginBottom: 5 }}>
            <span>Predicted SGPA (Estimate)</span>
            <span style={{ fontWeight: 700, color: "var(--violet)" }}>
              {result.sgpa != null ? `${fmt(result.sgpa)} / 10` : "Insufficient data"}
            </span>
          </div>
          <ProgressBar value={result.sgpa != null ? result.sgpa / 10 : 0} color="var(--peri)" height={12} />
        </div>

        <p style={{ fontSize: 12, color: "var(--mute)", marginTop: 12 }}>
          SGPA = Σ(Credit × Grade Point) ÷ Σ(Credits). Grade boundaries are provisional unless an official regulation grading scheme is published in Supabase.
        </p>
      </Card>
    </div>
  );
}
