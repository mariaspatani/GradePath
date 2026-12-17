"use client";

import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import RingChart from "@/components/ui/RingChart";
import ProgressBar from "@/components/ui/ProgressBar";
import EmptyState from "@/components/ui/EmptyState";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import { fmt } from "@/lib/demoData";

const NA = "Not available";
const TOTAL_SEMESTERS = 8;

export default function AcademicProfile() {
  const d = useAcademicData();

  const total = d.totalProgrammeCredits;
  const completionRatio = total && total > 0 ? Math.min(d.doneCredits / total, 1) : 0;
  const bestSgpa = d.semesters.length > 0 ? Math.max(...d.semesters.map((s) => s.sgpa)) : null;
  const sgpaBySem = new Map(d.semesters.map((s) => [s.sem, s.sgpa]));
  const initial = (d.studentName ?? "S").trim().charAt(0).toUpperCase() || "S";

  const stats = [
    { label: "Current CGPA", val: d.currentCgpa != null ? fmt(d.currentCgpa) : NA, color: "var(--violet)", bg: "var(--lav)" },
    { label: "Target CGPA", val: d.targetCgpa != null ? fmt(d.targetCgpa, 1) : NA, color: "#3d7a5b", bg: "#dcefe5" },
    { label: "Semesters done", val: `${d.semesters.length}`, color: "var(--ink)", bg: "var(--pearl)" },
    { label: "Credits completed", val: `${d.doneCredits}`, color: "var(--ink)", bg: "var(--pearl)" },
    { label: "Remaining credits", val: total != null ? `${Math.max(total - d.doneCredits, 0)}` : NA, color: "#8a6118", bg: "#fbebc8" },
    { label: "Best SGPA", val: bestSgpa != null ? fmt(bestSgpa) : NA, color: "var(--violet)", bg: "var(--lav)" },
  ];

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Profile hero */}
      <div style={{ borderRadius: 28, padding: "28px 32px", background: "linear-gradient(120deg,#cdd1ff,#ece3f7 55%,#f9dfe3)", boxShadow: "var(--raise)", border: "1px solid #fff", display: "flex", gap: 28, alignItems: "center", flexWrap: "wrap" }}>
        {/* Avatar */}
        <div style={{ width: 80, height: 80, borderRadius: 24, background: "linear-gradient(135deg,var(--peri),var(--rose))", boxShadow: "var(--raise)", display: "grid", placeItems: "center", flexShrink: 0 }}>
          <span style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 28, color: "#fff" }}>{initial}</span>
        </div>
        <div style={{ flex: 1 }}>
          <h2 style={{ fontFamily: "var(--font-manrope),sans-serif", fontSize: 28, fontWeight: 800, color: "var(--ink)", margin: 0 }}>{d.studentName ?? "Student"}</h2>
          <p style={{ margin: "4px 0 0", color: "#5a4f78", fontSize: 14 }}>
            {d.programme ?? "Programme not set"}{d.university ? ` · ${d.university}` : ""}
          </p>
          <p style={{ margin: "2px 0 0", color: "#5a4f78", fontSize: 13 }}>
            {d.currentSemester != null ? `Semester ${d.currentSemester}` : "Semester not set"}
          </p>
        </div>
        {d.currentCgpa != null && (
          <RingChart progress={d.currentCgpa / 10} color1="var(--peri)" color2="var(--rose)" centerLabel={fmt(d.currentCgpa)} centerSub="CGPA" size={140} />
        )}
      </div>

      {/* Stats grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 14 }}>
        {stats.map((r) => (
          <div key={r.label} style={{ padding: "16px 18px", borderRadius: 20, background: r.bg, boxShadow: "var(--raise)", border: "1px solid #fff" }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".04em" }}>{r.label}</div>
            <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: r.val === NA ? 16 : 24, color: r.color, marginTop: 4 }}>{r.val}</div>
          </div>
        ))}
      </div>

      {d.isEmpty ? (
        <Card>
          <SectionHeader title="Programme Progress" sub="Overall completion" />
          <EmptyState
            title="No academic records yet"
            message="No semester results have been added to your account. Add your results or upload a marksheet to populate your academic profile."
          />
        </Card>
      ) : (
        <>
          {/* Programme progress */}
          <Card>
            <SectionHeader title="Programme Progress" sub="Overall completion" />
            <div style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 600, color: "var(--mute)", marginBottom: 6 }}>
                <span>Credits completed</span>
                <span style={{ color: "var(--violet)" }}>
                  {total != null ? `${d.doneCredits} / ${total} (${Math.round(completionRatio * 100)}%)` : `${d.doneCredits} credits`}
                </span>
              </div>
              <ProgressBar value={completionRatio} color="var(--peri)" height={14} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(8,1fr)", gap: 6 }}>
              {Array.from({ length: TOTAL_SEMESTERS }, (_, i) => i + 1).map((sem) => {
                const sgpa = sgpaBySem.get(sem);
                const done = sgpa != null;
                const inProgress = !done && sem === d.currentSemester;
                return (
                  <div key={sem} style={{ padding: "10px 6px", borderRadius: 14, textAlign: "center", border: "1.5px solid", background: done ? "var(--lav)" : inProgress ? "#fbebc8" : "var(--pearl)", borderColor: done ? "var(--peri)" : inProgress ? "#E3B25C" : "var(--lav)" }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: "var(--mute)" }}>S{sem}</div>
                    {done && <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 13, color: "var(--violet)", marginTop: 2 }}>{fmt(sgpa)}</div>}
                    {inProgress && <div style={{ fontSize: 9, color: "#8a6118", fontWeight: 600, marginTop: 2 }}>Live</div>}
                    {!done && !inProgress && <div style={{ fontSize: 9, color: "var(--mute)", marginTop: 2 }}>—</div>}
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Academic details */}
          <Card>
            <SectionHeader title="Academic Details" />
            <div style={{ display: "grid", gap: 10 }}>
              {[
                { label: "Programme", val: d.programme ?? NA },
                { label: "University", val: d.university ?? NA },
                { label: "Admission year", val: d.admissionYear != null ? String(d.admissionYear) : NA },
                { label: "Current semester", val: d.currentSemester != null ? `Semester ${d.currentSemester}` : NA },
              ].map((r) => (
                <div key={r.label} style={{ display: "flex", gap: 16, padding: "10px 14px", borderRadius: 14, background: "var(--pearl)", boxShadow: "var(--inset)", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "var(--mute)" }}>{r.label}</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "var(--ink)", textAlign: "right" }}>{r.val}</span>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
