"use client";

/**
 * src/components/app/pages/ResultsEntryForm.tsx
 *
 * Manual "Add previous results" workflow for the Previous Results page.
 *
 * Because OCR / automatic extraction is not configured, a student enters their
 * semester results themselves, reviews them, and explicitly saves. Nothing is
 * invented: the values written are exactly those the student typed, stored via
 * the shared data-access layer (src/lib/data) which is RLS-scoped to the
 * signed-in student.
 *
 * Two entry modes:
 *   • Course-wise — code + credits + grade per course; SGPA is derived from
 *     grade points so it can never drift from the course rows.
 *   • SGPA only   — a single SGPA + total credits, when subject detail is
 *     unavailable.
 *
 * Saved rows use result_type = 'verified' and entry_source = 'manual' so they
 * appear in the Previous Results view (which renders verified records).
 * Real Mode only — Demo Mode shows a notice and never writes.
 */

import { useMemo, useState } from "react";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import DemoBadge from "@/components/ui/DemoBadge";
import { useAppMode } from "@/lib/context/AppModeContext";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import {
  createSemesterResult,
  createCourseResult,
  listSemesterResults,
} from "@/lib/data";
import { GRADE_TABLE } from "@/lib/demoData";

const GRADES = Object.keys(GRADE_TABLE); // ["S","A+","A","B+","B","C","D","F"]

interface Row {
  key: number;
  code: string;
  title: string;
  credits: string;
  grade: string;
}

let rowSeq = 1;
const blankRow = (): Row => ({ key: rowSeq++, code: "", title: "", credits: "", grade: "A" });

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "8px 10px",
  borderRadius: 10,
  border: "1.5px solid var(--lav)",
  background: "#fff",
  fontSize: 13,
  color: "var(--ink)",
  outline: "none",
  boxSizing: "border-box",
};

export default function ResultsEntryForm() {
  const { mode } = useAppMode();
  const d = useAcademicData();
  const isDemo = mode === "demo";

  const [entryMode, setEntryMode] = useState<"courses" | "sgpa">("courses");
  const [semester, setSemester] = useState("1");
  const [rows, setRows] = useState<Row[]>([blankRow()]);
  const [sgpa, setSgpa] = useState("");
  const [credits, setCredits] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // ── Derived SGPA preview (course-wise) ──────────────────────────────────────
  const parsed = useMemo(
    () =>
      rows
        .map((r) => ({
          ...r,
          creditsNum: Number(r.credits),
          gradePoint: GRADE_TABLE[r.grade] ?? 0,
        }))
        .filter((r) => r.code.trim() !== "" && Number.isFinite(r.creditsNum) && r.creditsNum > 0),
    [rows]
  );

  const preview = useMemo(() => {
    const totalCredits = parsed.reduce((a, r) => a + r.creditsNum, 0);
    const points = parsed.reduce((a, r) => a + r.creditsNum * r.gradePoint, 0);
    return {
      totalCredits,
      sgpa: totalCredits > 0 ? points / totalCredits : null,
    };
  }, [parsed]);

  // ── Row editing ─────────────────────────────────────────────────────────────
  function updateRow(key: number, patch: Partial<Row>) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }
  function addRow() {
    setRows((prev) => [...prev, blankRow()]);
  }
  function removeRow(key: number) {
    setRows((prev) => (prev.length <= 1 ? prev : prev.filter((r) => r.key !== key)));
  }

  function reset() {
    setRows([blankRow()]);
    setSgpa("");
    setCredits("");
  }

  // ── Save ────────────────────────────────────────────────────────────────────
  async function save() {
    if (isDemo) return;
    setMsg(null);

    const semNum = Number(semester);
    if (!Number.isInteger(semNum) || semNum < 1 || semNum > 20) {
      setMsg({ ok: false, text: "Choose a valid semester." });
      return;
    }

    setSaving(true);
    try {
      // Guard against creating a duplicate official result for this semester.
      const existing = await listSemesterResults({ resultType: "verified" });
      if (!existing.error && existing.data?.some((r) => r.semester_number === semNum)) {
        setMsg({
          ok: false,
          text: `A verified result for Semester ${semNum} already exists. Remove it before adding a new one.`,
        });
        return;
      }

      if (entryMode === "sgpa") {
        const s = Number(sgpa);
        const c = Number(credits);
        if (!Number.isFinite(s) || s < 0 || s > 10) {
          setMsg({ ok: false, text: "SGPA must be a number between 0 and 10." });
          return;
        }
        if (!Number.isFinite(c) || c <= 0) {
          setMsg({ ok: false, text: "Enter the total credits for the semester." });
          return;
        }
        const res = await createSemesterResult({
          semester_number: semNum,
          sgpa_direct: Number(s.toFixed(2)),
          total_credits_direct: c,
          result_type: "verified",
          entry_source: "manual",
        });
        if (res.error) {
          setMsg({ ok: false, text: res.error });
          return;
        }
      } else {
        if (parsed.length === 0) {
          setMsg({ ok: false, text: "Add at least one course with a code and credits." });
          return;
        }
        const res = await createSemesterResult({
          semester_number: semNum,
          result_type: "verified",
          entry_source: "manual",
        });
        if (res.error || !res.data) {
          setMsg({ ok: false, text: res.error ?? "Could not save the semester result." });
          return;
        }
        const semesterResultId = res.data.id;

        for (const r of parsed) {
          const cr = await createCourseResult({
            semester_result_id: semesterResultId,
            course_code: r.code.trim(),
            course_title: r.title.trim() || r.code.trim(),
            credits: r.creditsNum,
            grade: r.grade,
            grade_point: r.gradePoint,
            result_status: r.grade === "F" ? "fail" : "pass",
            result_type: "verified",
            entry_source: "manual",
          });
          if (cr.error) {
            setMsg({
              ok: false,
              text: `Semester saved, but course “${r.code}” failed: ${cr.error}`,
            });
            return;
          }
        }
      }

      setMsg({ ok: true, text: `Semester ${semNum} results saved to your records.` });
      reset();
      d.reload(); // refresh dashboard + Previous Results with the new data
    } catch {
      setMsg({ ok: false, text: "Network error — the results were not saved. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  // ── Demo notice ─────────────────────────────────────────────────────────────
  if (isDemo) {
    return (
      <Card>
        <SectionHeader
          title="Add previous results"
          sub="Enter your semester results so GradePath can compute SGPA and CGPA."
        />
        <div style={{
          display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap",
          padding: "12px 14px", borderRadius: 14,
          background: "#fef9e7", border: "1px dashed #e3b25c", color: "#8a6118", fontSize: 13, fontWeight: 600,
        }}>
          <DemoBadge />
          <span>Result entry is available in Real Mode. Demo Mode uses sample data only.</span>
        </div>
      </Card>
    );
  }

  // ── Render (Real Mode) ──────────────────────────────────────────────────────
  return (
    <Card>
      <SectionHeader
        title="Add previous results"
        sub="Enter a completed semester's results and save them to your academic records. Values are stored exactly as you enter them — nothing is generated automatically."
      />

      {/* Mode toggle + semester */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end", marginBottom: 14 }}>
        <div>
          <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--mute)", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".04em" }}>
            Semester
          </label>
          <select value={semester} onChange={(e) => setSemester(e.target.value)} disabled={saving}
            style={{ ...inputStyle, width: 160, fontWeight: 600, cursor: "pointer" }}>
            {Array.from({ length: 8 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>Semester {n}</option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--mute)", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".04em" }}>
            Entry method
          </label>
          <div style={{ display: "inline-flex", background: "var(--lav)", borderRadius: 12, padding: 3 }}>
            {([["courses", "Course-wise"], ["sgpa", "SGPA only"]] as const).map(([val, label]) => (
              <button key={val} type="button" onClick={() => setEntryMode(val)} disabled={saving}
                style={{
                  padding: "7px 14px", borderRadius: 9, border: 0, fontSize: 13, fontWeight: 600,
                  cursor: saving ? "not-allowed" : "pointer",
                  background: entryMode === val ? "#fff" : "transparent",
                  color: entryMode === val ? "var(--violet)" : "var(--mute)",
                  boxShadow: entryMode === val ? "var(--raise)" : "none",
                }}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {entryMode === "sgpa" ? (
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <div style={{ minWidth: 160 }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--mute)", marginBottom: 6 }}>SGPA (0–10)</label>
            <input type="number" min={0} max={10} step={0.01} value={sgpa}
              onChange={(e) => setSgpa(e.target.value)} disabled={saving}
              placeholder="e.g. 8.42" style={inputStyle} />
          </div>
          <div style={{ minWidth: 160 }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--mute)", marginBottom: 6 }}>Total credits</label>
            <input type="number" min={0} step={1} value={credits}
              onChange={(e) => setCredits(e.target.value)} disabled={saving}
              placeholder="e.g. 22" style={inputStyle} />
          </div>
        </div>
      ) : (
        <>
          {/* Course rows */}
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1.1fr 2fr 0.8fr 0.9fr 36px", gap: 8, fontSize: 11, fontWeight: 700, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".04em" }}>
              <span>Code</span><span>Title</span><span>Credits</span><span>Grade</span><span />
            </div>
            {rows.map((r) => (
              <div key={r.key} style={{ display: "grid", gridTemplateColumns: "1.1fr 2fr 0.8fr 0.9fr 36px", gap: 8, alignItems: "center" }}>
                <input value={r.code} onChange={(e) => updateRow(r.key, { code: e.target.value })} disabled={saving}
                  placeholder="CS301" style={inputStyle} />
                <input value={r.title} onChange={(e) => updateRow(r.key, { title: e.target.value })} disabled={saving}
                  placeholder="Operating Systems" style={inputStyle} />
                <input type="number" min={0} step={1} value={r.credits} onChange={(e) => updateRow(r.key, { credits: e.target.value })} disabled={saving}
                  placeholder="4" style={inputStyle} />
                <select value={r.grade} onChange={(e) => updateRow(r.key, { grade: e.target.value })} disabled={saving}
                  style={{ ...inputStyle, cursor: "pointer" }}>
                  {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
                <button type="button" onClick={() => removeRow(r.key)} disabled={saving || rows.length <= 1}
                  aria-label="Remove course"
                  style={{
                    width: 36, height: 36, borderRadius: 10, border: "1px solid rgba(192,57,43,.25)",
                    background: "rgba(192,57,43,.08)", color: "#c0392b", cursor: rows.length <= 1 ? "not-allowed" : "pointer",
                    fontSize: 14, fontWeight: 700, opacity: rows.length <= 1 ? 0.4 : 1,
                  }}>
                  ✕
                </button>
              </div>
            ))}
          </div>

          <button type="button" onClick={addRow} disabled={saving}
            style={{
              marginTop: 10, padding: "7px 14px", borderRadius: 10, background: "#fff",
              border: "1.5px solid var(--lav)", color: "var(--violet)", fontSize: 13, fontWeight: 600,
              cursor: saving ? "not-allowed" : "pointer",
            }}>
            + Add course
          </button>

          {/* Live SGPA preview */}
          <div style={{ marginTop: 12, fontSize: 13, color: "var(--mute)" }}>
            {parsed.length === 0
              ? "Add a course code and credits to preview the SGPA."
              : <>Preview · {parsed.length} course{parsed.length === 1 ? "" : "s"} · {preview.totalCredits} credits · SGPA <b style={{ color: "var(--violet)" }}>{preview.sgpa?.toFixed(2)}</b></>}
          </div>
        </>
      )}

      {/* Save */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 16, flexWrap: "wrap" }}>
        <button onClick={save} disabled={saving}
          style={{
            padding: "10px 20px", borderRadius: 14, border: 0, fontWeight: 600, fontSize: 14,
            background: saving ? "var(--lav)" : "linear-gradient(180deg,#8d94f0,var(--violet))",
            color: saving ? "var(--mute)" : "#fff",
            cursor: saving ? "not-allowed" : "pointer",
            boxShadow: saving ? "none" : "0 1px 0 rgba(255,255,255,.5) inset,0 6px 0 #43367a,0 14px 22px rgba(91,75,154,.35)",
            transition: "all .15s",
          }}>
          {saving ? "Saving…" : "Save results"}
        </button>
        <span style={{ fontSize: 12, color: "var(--mute)" }}>
          Saved as a verified result for Semester {semester}.
        </span>
      </div>

      {msg && (
        <div style={{
          marginTop: 12, padding: "10px 14px", borderRadius: 12, fontSize: 13, fontWeight: 600,
          background: msg.ok ? "#dcefe5" : "#fde8e8", color: msg.ok ? "#3d7a5b" : "#c0392b",
        }}>
          {msg.ok ? "✓" : "✕"} {msg.text}
        </div>
      )}
    </Card>
  );
}
