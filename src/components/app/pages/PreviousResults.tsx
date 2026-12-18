"use client";

import { useState } from "react";
import Card from "@/components/ui/Card";
import DemoBadge from "@/components/ui/DemoBadge";
import ProgressBar from "@/components/ui/ProgressBar";
import EmptyState from "@/components/ui/EmptyState";
import MarksheetUploads from "./MarksheetUploads";
import ResultsEntryForm from "./ResultsEntryForm";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import { useAppMode } from "@/lib/context/AppModeContext";
import { GRADE_COLORS, fmt } from "@/lib/demoData";

export default function PreviousResults({
  onGoProfile,
}: {
  onGoProfile?: () => void;
}) {
  const d = useAcademicData();
  const { mode } = useAppMode();
  const [openSem, setOpenSem] = useState<number | null>(null);

  const semOpen = d.semesters.length > 0 ? d.semesters[d.semesters.length - 1].sem : null;
  const isOpenSem = openSem ?? semOpen;

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {mode === "real" && d.currentSemester == null && (
        <Card>
          <EmptyState
            title="Current semester not set"
            message="Set your current semester in Academic Profile so GradePath automatically scopes Previous Results to the semesters preceding your current semester."
            action={
              onGoProfile ? (
                <button type="button" className="btn" style={{ padding: "9px 18px", fontSize: 13 }} onClick={onGoProfile}>
                  Configure Academic Profile →
                </button>
              ) : undefined
            }
          />
        </Card>
      )}

      {d.currentSemester != null && (
        <div style={{
          padding: "10px 16px", borderRadius: 14, background: "var(--lav)",
          color: "var(--violet)", fontSize: 12.5, fontWeight: 600,
        }}>
          {d.currentSemester > 1
            ? `Showing verified results for Semesters 1–${d.currentSemester - 1} (preceding your current Semester ${d.currentSemester}).`
            : "You are currently in Semester 1 — no preceding semesters yet."}
        </div>
      )}
      {/* Summary row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
        {[
          { label: "Semesters completed", val: `${d.semesters.length}`, color: "var(--violet)", bg: "var(--lav)" },
          { label: "Total credits earned", val: `${d.doneCredits}`, color: "#3d7a5b", bg: "#dcefe5" },
          { label: "Current CGPA", val: d.currentCgpa != null ? fmt(d.currentCgpa) : "Not available", color: "var(--ink)", bg: "var(--pearl)" },
        ].map((r) => (
          <div key={r.label} style={{ padding: "16px 18px", borderRadius: 20, background: r.bg, boxShadow: "var(--raise)", border: "1px solid #fff" }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".04em" }}>{r.label}</div>
            <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: r.val === "Not available" ? 18 : 28, color: r.color, marginTop: 4 }}>{r.val}</div>
          </div>
        ))}
      </div>

      {d.semesters.length === 0 && (
        <Card>
          <EmptyState
            title="No results yet"
            message="No semester results have been added to your account. Upload a marksheet below or add your results to see them here."
          />
        </Card>
      )}

      {/* Semester accordion */}
      {d.semesters.map((sem) => {
        const subjects = d.subjectRecords.filter((s) => s.sem === sem.sem);
        const isOpen = isOpenSem === sem.sem;

        return (
          <Card key={sem.sem} style={{ padding: 0, overflow: "hidden" }}>
            {/* Header */}
            <button
              onClick={() => setOpenSem(isOpen ? -1 : sem.sem)}
              style={{
                display: "flex", width: "100%", alignItems: "center", gap: 16,
                padding: "18px 22px", background: "none", border: 0, cursor: "pointer",
                textAlign: "left",
              }}
            >
              <div style={{ width: 44, height: 44, borderRadius: 14, background: "var(--lav)", display: "grid", placeItems: "center", flexShrink: 0, boxShadow: "var(--inset)" }}>
                <span style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 14, color: "var(--violet)" }}>S{sem.sem}</span>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 16, color: "var(--ink)" }}>
                  Semester {sem.sem}
                </div>
                <div style={{ fontSize: 12, color: "var(--mute)" }}>{sem.credits} credits · {subjects.length} subjects</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 24, color: "var(--violet)" }}>{fmt(sem.sgpa)}</div>
                <div style={{ fontSize: 11, color: "var(--mute)" }}>SGPA</div>
              </div>
              <div style={{ marginLeft: 8, width: 80 }}>
                <ProgressBar value={sem.sgpa / 10} color="var(--peri)" height={6} animated={false} />
              </div>
              <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="var(--mute)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
                style={{ transform: isOpen ? "rotate(180deg)" : "none", transition: "transform .2s", flexShrink: 0 }}>
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>

            {/* Subject table */}
            {isOpen && (
              <div style={{ borderTop: "1px solid var(--lav)", padding: "4px 0 12px" }}>
                <div style={{ padding: "8px 22px 4px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".04em" }}>Subjects</span>
                  {mode === "demo" && <DemoBadge />}
                </div>
                {subjects.length === 0 ? (
                  <div style={{ padding: "10px 22px" }}>
                    <EmptyState compact title="No subject details" message="Subject-wise marks are not available for this semester." />
                  </div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                      <thead>
                        <tr>
                          {["Code", "Subject", "Credits", "Grade", "Grade Points"].map((h) => (
                            <th key={h} style={{ textAlign: "left", padding: "6px 22px", fontSize: 11, fontWeight: 700, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".04em" }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {subjects.map((s) => (
                          <tr key={s.code} style={{ borderTop: "1px solid rgba(230,224,245,.4)" }}>
                            <td style={{ padding: "10px 22px", fontFamily: "var(--font-manrope),sans-serif", fontWeight: 700, fontSize: 12, color: "var(--mute)" }}>{s.code}</td>
                            <td style={{ padding: "10px 22px", fontWeight: 600, color: "var(--ink)", maxWidth: 240 }}>{s.name}</td>
                            <td style={{ padding: "10px 22px", color: "var(--mute)" }}>{s.credits}</td>
                            <td style={{ padding: "10px 22px" }}>
                              <span style={{
                                display: "inline-block", padding: "2px 10px", borderRadius: 99, fontSize: 12, fontWeight: 700,
                                background: `${GRADE_COLORS[s.grade] ?? "#aaa"}22`, color: GRADE_COLORS[s.grade] ?? "#aaa",
                                border: `1px solid ${GRADE_COLORS[s.grade] ?? "#aaa"}55`,
                              }}>{s.grade}</span>
                            </td>
                            <td style={{ padding: "10px 22px", fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, color: GRADE_COLORS[s.grade] ?? "#aaa" }}>{s.gradePoint}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </Card>
        );
      })}

      {/* ── Add previous results (manual entry / review before saving) ── */}
      <ResultsEntryForm />

      {/* ── Marksheet upload section (live — uses real Supabase) ── */}
      <MarksheetUploads />
    </div>
  );
}
