"use client";

import { useState, useMemo } from "react";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import DemoBadge from "@/components/ui/DemoBadge";
import EmptyState from "@/components/ui/EmptyState";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import { useAppMode } from "@/lib/context/AppModeContext";
import {
  evaluateSubjectPrediction,
  predictSemesterSgpa,
  predictSubjectOutcome,
} from "@/lib/academicPrediction";
import {
  deleteCurrentSubjectAction,
  extractInternalMarksheetAction,
  saveCurrentSemesterBatchAction,
  saveCurrentSubjectAction,
  type ExtractedInternalSubject,
  type InternalMarksheetExtraction,
} from "@/lib/actions/academicActions";
import type { AssessmentCategory, CurrentSubject } from "@/lib/types";

interface SchemeConfig {
  seriesCount: 1 | 2;
  seriesMax: number;
  assignmentMax: number;
  attendanceMax: number;
  internalMax: number;
  externalMax: number;
  externalPassMin: number;
}

const DEFAULT_SCHEME: SchemeConfig = {
  seriesCount: 2,
  seriesMax: 30,
  assignmentMax: 10,
  attendanceMax: 10,
  internalMax: 50,
  externalMax: 50,
  externalPassMin: 20,
};

function SubjectCard({
  sub,
  isReal,
  scheme,
  onSave,
  onDelete,
  onPreviewExternal,
}: {
  sub: CurrentSubject;
  isReal: boolean;
  scheme: SchemeConfig;
  onSave: (updated: CurrentSubject) => Promise<void>;
  onDelete: (sub: CurrentSubject) => Promise<void>;
  onPreviewExternal: (code: string, val: number | null) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [code, setCode] = useState(sub.code);
  const [name, setName] = useState(sub.name);
  const [credits, setCredits] = useState(String(sub.credits));
  const [internalMark, setInternalMark] = useState(sub.internalMark != null ? String(sub.internalMark) : "");
  const [series1, setSeries1] = useState(sub.series1 != null ? String(sub.series1) : "");
  const [series2, setSeries2] = useState(sub.series2 != null ? String(sub.series2) : "");
  const [assignmentMark, setAssignmentMark] = useState(sub.assignmentMark != null ? String(sub.assignmentMark) : "");
  const [attendanceMark, setAttendanceMark] = useState(sub.attendanceMark != null ? String(sub.attendanceMark) : "");
  const [expectedExternal, setExpectedExternal] = useState(sub.expectedExternal != null ? String(sub.expectedExternal) : "");

  const effectiveSub: CurrentSubject = {
    ...sub,
    internalMax: sub.internalMax ?? scheme.internalMax,
    externalMax:
      sub.externalMax ?? Math.max(0, 100 - (sub.internalMax ?? scheme.internalMax)),
    externalPassMin:
      sub.externalPassMin ??
      Math.round((sub.externalMax ?? Math.max(0, 100 - (sub.internalMax ?? scheme.internalMax))) * 0.4),
  };

  const pred = predictSubjectOutcome(effectiveSub);
  const evalInfo = evaluateSubjectPrediction(effectiveSub);

  const statCell = (label: string, val: string | number | null, max?: number) => (
    <div style={{ padding: "8px 12px", background: "var(--pearl)", borderRadius: 12, textAlign: "center", minWidth: 74 }}>
      <div style={{ fontSize: 11, color: "var(--mute)", fontWeight: 600 }}>{label}</div>
      <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 15, color: "var(--ink)", marginTop: 2 }}>
        {val ?? "—"}
        {max ? <span style={{ fontSize: 11, color: "var(--mute)" }}>/{max}</span> : null}
      </div>
    </div>
  );

  async function handleSaveEdit() {
    setSaving(true);
    const numOrNull = (s: string) => (s.trim() === "" ? null : Number(s));
    await onSave({
      ...sub,
      code: code.trim(),
      name: name.trim(),
      credits: Number(credits) || 0,
      internalMark: numOrNull(internalMark),
      internalMax: scheme.internalMax,
      series1: numOrNull(series1),
      series1Max: scheme.seriesMax,
      series2: scheme.seriesCount === 2 ? numOrNull(series2) : null,
      series2Max: scheme.seriesMax,
      assignmentMark: numOrNull(assignmentMark),
      assignmentMax: scheme.assignmentMax,
      attendanceMark: numOrNull(attendanceMark),
      attendanceMax: scheme.attendanceMax,
      expectedExternal: numOrNull(expectedExternal),
      externalMax: scheme.externalMax,
      externalPassMin: scheme.externalPassMin,
    });
    setSaving(false);
    setEditing(false);
  }

  return (
    <div style={{ border: "1px solid rgba(230,224,245,.8)", borderRadius: 20, overflow: "hidden", background: "#fff" }}>
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        style={{ display: "flex", width: "100%", alignItems: "center", gap: 14, padding: "14px 18px", background: "none", border: 0, cursor: "pointer", textAlign: "left" }}
      >
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: "var(--ink)" }}>{sub.name}</div>
          <div style={{ fontSize: 12, color: "var(--mute)", marginTop: 2 }}>
            {sub.code} · {sub.credits} cr · {sub.type}
            {sub.internalMark != null ? ` · Internal ${sub.internalMark}/${effectiveSub.internalMax}` : ""}
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 11, color: "var(--mute)" }}>Est. Grade</div>
          <div style={{
            fontFamily: "var(--font-manrope),sans-serif",
            fontWeight: 800,
            fontSize: pred ? 18 : 12,
            color: pred ? "var(--violet)" : "#92400e",
          }}>
            {pred ? pred.predictedGrade : evalInfo.statusLabel}
          </div>
        </div>
        <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="var(--mute)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
          style={{ transform: expanded ? "rotate(180deg)" : "none", transition: "transform .2s", flexShrink: 0 }}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {expanded && (
        <div style={{ borderTop: "1px solid var(--lav)", padding: "14px 18px", display: "grid", gap: 12 }}>
          {!editing ? (
            <>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                {statCell("Internal", sub.internalMark, effectiveSub.internalMax)}
                {statCell("Series 1", sub.series1, sub.series1Max ?? scheme.seriesMax)}
                {scheme.seriesCount === 2 && statCell("Series 2", sub.series2, sub.series2Max ?? scheme.seriesMax)}
                {statCell("Assignment", sub.assignmentMark, sub.assignmentMax ?? scheme.assignmentMax)}
                {statCell("Attendance", sub.attendanceMark ?? null, sub.attendanceMax ?? scheme.attendanceMax)}
                {statCell("Exp. External", sub.expectedExternal, effectiveSub.externalMax)}
                <div style={{ padding: "8px 12px", background: "var(--lav)", borderRadius: 12, textAlign: "center", minWidth: 80 }}>
                  <div style={{ fontSize: 11, color: "var(--mute)", fontWeight: 600 }}>Est. Total</div>
                  <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 15, color: "var(--violet)", marginTop: 2 }}>
                    {pred ? `${pred.totalObtained}/${pred.totalMax}` : "—"}
                  </div>
                </div>
              </div>

              {/* Scenario slider for expected external */}
              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "10px 12px", borderRadius: 12, background: "var(--pearl)" }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--mute)" }}>
                  Explore Expected External (/{effectiveSub.externalMax}):
                </span>
                <input
                  type="range"
                  min={0}
                  max={effectiveSub.externalMax}
                  value={sub.expectedExternal ?? Math.round((effectiveSub.externalMax ?? 100) * 0.6)}
                  onChange={(e) => onPreviewExternal(sub.code, Number(e.target.value))}
                  style={{ flex: 1, minWidth: 140 }}
                />
                <span style={{ fontWeight: 800, fontSize: 13, color: "var(--violet)", minWidth: 50 }}>
                  {sub.expectedExternal ?? "—"}
                </span>
              </div>

              {isReal && (
                <div style={{ display: "flex", gap: 10 }}>
                  <button type="button" className="btn-soft" style={{ padding: "7px 14px", fontSize: 12 }} onClick={() => setEditing(true)}>
                    Edit Marks
                  </button>
                  <button
                    type="button"
                    style={{
                      padding: "7px 14px", fontSize: 12, borderRadius: 10, cursor: "pointer",
                      background: "rgba(192,57,43,.08)", color: "#c0392b", border: "1px solid rgba(192,57,43,.25)", fontWeight: 600,
                    }}
                    onClick={() => onDelete(sub)}
                  >
                    Remove
                  </button>
                </div>
              )}
            </>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10 }}>
                <div>
                  <label style={lbl}>Code</label>
                  <input className="field" value={code} onChange={(e) => setCode(e.target.value)} />
                </div>
                <div>
                  <label style={lbl}>Subject Name</label>
                  <input className="field" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div>
                  <label style={lbl}>Credits</label>
                  <input type="number" step="0.5" className="field" value={credits} onChange={(e) => setCredits(e.target.value)} />
                </div>
                <div>
                  <label style={lbl}>Internal (/{scheme.internalMax})</label>
                  <input type="number" max={scheme.internalMax} className="field" value={internalMark} onChange={(e) => setInternalMark(e.target.value)} />
                </div>
                <div>
                  <label style={lbl}>Series 1 (/{scheme.seriesMax})</label>
                  <input type="number" max={scheme.seriesMax} className="field" value={series1} onChange={(e) => setSeries1(e.target.value)} />
                </div>
                {scheme.seriesCount === 2 && (
                  <div>
                    <label style={lbl}>Series 2 (/{scheme.seriesMax})</label>
                    <input type="number" max={scheme.seriesMax} className="field" value={series2} onChange={(e) => setSeries2(e.target.value)} />
                  </div>
                )}
                <div>
                  <label style={lbl}>Assignment (/{scheme.assignmentMax})</label>
                  <input type="number" max={scheme.assignmentMax} className="field" value={assignmentMark} onChange={(e) => setAssignmentMark(e.target.value)} />
                </div>
                <div>
                  <label style={lbl}>Attendance (/{scheme.attendanceMax})</label>
                  <input type="number" max={scheme.attendanceMax} className="field" value={attendanceMark} onChange={(e) => setAttendanceMark(e.target.value)} />
                </div>
                <div>
                  <label style={lbl}>Exp. External (/{scheme.externalMax})</label>
                  <input type="number" max={scheme.externalMax} className="field" value={expectedExternal} onChange={(e) => setExpectedExternal(e.target.value)} />
                </div>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" className="btn" style={{ padding: "8px 16px", fontSize: 12.5 }} onClick={handleSaveEdit} disabled={saving}>
                  {saving ? "Saving…" : "Save Marks"}
                </button>
                <button type="button" className="btn-soft" style={{ padding: "8px 14px", fontSize: 12.5 }} onClick={() => setEditing(false)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function CurrentSemester({
  onGoProfile,
}: {
  onGoProfile?: () => void;
}) {
  const d = useAcademicData();
  const { mode } = useAppMode();
  const isReal = mode === "real";

  const [scheme, setScheme] = useState<SchemeConfig>(DEFAULT_SCHEME);
  const [showScheme, setShowScheme] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [previewOverrides, setPreviewOverrides] = useState<Record<string, number | null>>({});
  const [actionMsg, setActionMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Internal marksheet upload & extraction state
  const [imFile, setImFile] = useState<File | null>(null);
  const [imExtracting, setImExtracting] = useState(false);
  const [imSaving, setImSaving] = useState(false);
  const [imExtraction, setImExtraction] = useState<InternalMarksheetExtraction | null>(null);
  const [imMsg, setImMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Add new subject form
  const [newCode, setNewCode] = useState("");
  const [newName, setNewName] = useState("");
  const [newCredits, setNewCredits] = useState("4");
  const [newInternal, setNewInternal] = useState("");
  const [newSeries1, setNewSeries1] = useState("");
  const [newSeries2, setNewSeries2] = useState("");
  const [newAssignment, setNewAssignment] = useState("");
  const [newExpectedExt, setNewExpectedExt] = useState("");
  const [adding, setAdding] = useState(false);

  const subjects = useMemo(
    () =>
      d.currentSubjects.map((s) =>
        s.code in previewOverrides
          ? { ...s, expectedExternal: previewOverrides[s.code] }
          : s
      ),
    [d.currentSubjects, previewOverrides]
  );

  const semPred = useMemo(() => predictSemesterSgpa(subjects), [subjects]);
  const projectedCgpa = useMemo(() => {
    if (semPred.sgpa == null || semPred.totalCredits <= 0) return null;
    const totalPts = d.donePoints + semPred.sgpa * semPred.totalCredits;
    const totalCr = d.doneCredits + semPred.totalCredits;
    return totalCr > 0 ? totalPts / totalCr : null;
  }, [semPred, d.donePoints, d.doneCredits]);

  async function handleAddSubject(e: React.FormEvent) {
    e.preventDefault();
    if (!isReal) return;
    setActionMsg(null);
    setAdding(true);

    const numOrNull = (s: string) => (s.trim() === "" ? null : Number(s));
    const res = await saveCurrentSubjectAction({
      semesterNumber: d.currentSemester ?? 1,
      subject: {
        code: newCode.trim(),
        name: newName.trim(),
        credits: Number(newCredits) || 0,
        type: "theory",
        internalMark: numOrNull(newInternal),
        internalMax: scheme.internalMax,
        series1: numOrNull(newSeries1),
        series1Max: scheme.seriesMax,
        series2: scheme.seriesCount === 2 ? numOrNull(newSeries2) : null,
        series2Max: scheme.seriesMax,
        assignmentMark: numOrNull(newAssignment),
        assignmentMax: scheme.assignmentMax,
        expectedExternal: numOrNull(newExpectedExt),
        externalMax: scheme.externalMax,
        externalPassMin: scheme.externalPassMin,
      },
    });
    setAdding(false);
    if (!res.success) {
      setActionMsg({ ok: false, text: res.error });
      return;
    }
    setNewCode("");
    setNewName("");
    setNewInternal("");
    setNewSeries1("");
    setNewSeries2("");
    setNewAssignment("");
    setNewExpectedExt("");
    setShowAdd(false);
    setActionMsg({ ok: true, text: "Subject added to current semester." });
    d.reload();
  }

  async function handleUpdateSubject(updated: CurrentSubject) {
    if (!isReal) return;
    setActionMsg(null);
    const res = await saveCurrentSubjectAction({
      semesterNumber: d.currentSemester ?? 1,
      subject: updated,
    });
    if (!res.success) {
      setActionMsg({ ok: false, text: res.error });
      return;
    }
    setActionMsg({ ok: true, text: `Saved marks for ${updated.code}.` });
    d.reload();
  }

  async function handleDeleteSubject(sub: CurrentSubject) {
    if (!isReal || !sub.id) return;
    const res = await deleteCurrentSubjectAction(sub.id);
    if (!res.success) {
      setActionMsg({ ok: false, text: res.error ?? "Failed to remove subject." });
      return;
    }
    setActionMsg({ ok: true, text: `Removed ${sub.code}.` });
    d.reload();
  }

  async function handleExtractInternalMarksheet() {
    if (!isReal || !imFile || d.currentSemester == null) return;
    setImExtracting(true);
    setImMsg(null);
    const fd = new FormData();
    fd.append("file", imFile);
    fd.append("semesterNumber", String(d.currentSemester));
    const res = await extractInternalMarksheetAction(fd);
    setImExtracting(false);
    if (!res.success) {
      setImMsg({ ok: false, text: res.error });
      return;
    }

    // Merge with existing currentSubjects (exact subjectCode match) without inventing credits
    const existingByCode = new Map(
      d.currentSubjects.map((s) => [s.code.trim().toUpperCase().replace(/[\s\-_]+/g, ""), s])
    );

    const enrichedSubjects: ExtractedInternalSubject[] = res.extraction.subjects.map((sub) => {
      const norm = sub.subjectCode.trim().toUpperCase().replace(/[\s\-_]+/g, "");
      const match = existingByCode.get(norm);
      const credits =
        sub.creditSource === "curriculum"
          ? sub.credits
          : match && match.credits > 0
          ? match.credits
          : 0;
      const creditSource =
        sub.creditSource === "curriculum"
          ? "curriculum"
          : match && match.credits > 0
          ? match.creditSource ?? "manual"
          : "missing";

      return {
        ...sub,
        subjectName: match?.name ?? sub.subjectName,
        credits,
        creditsConfirmed: credits > 0,
        creditSource,
      };
    });

    setImExtraction({
      ...res.extraction,
      subjects: enrichedSubjects,
    });
    setImMsg({
      ok: true,
      text: `Extracted ${enrichedSubjects.length} subject${enrichedSubjects.length === 1 ? "" : "s"} across ${res.extraction.presentCategories.length} assessment ${res.extraction.presentCategories.length === 1 ? "category" : "categories"}. Review and confirm before saving.`,
    });
  }

  async function handleSaveMappedInternals() {
    if (!isReal || !imExtraction || d.currentSemester == null) return;
    const unconfirmed = imExtraction.subjects.filter((s) => !s.credits || s.credits <= 0);
    if (unconfirmed.length > 0) {
      setImMsg({
        ok: false,
        text: `Please confirm valid credits (> 0) for: ${unconfirmed.map((u) => u.subjectCode).join(", ")}.`,
      });
      return;
    }

    setImSaving(true);
    setImMsg(null);

    const existingByCode = new Map(
      d.currentSubjects.map((s) => [s.code.trim().toUpperCase().replace(/[\s\-_]+/g, ""), s])
    );

    const subjectsToSave: CurrentSubject[] = imExtraction.subjects.map((sub) => {
      const norm = sub.subjectCode.trim().toUpperCase().replace(/[\s\-_]+/g, "");
      const match = existingByCode.get(norm);
      const findComp = (code: string) =>
        sub.components.find((c) => c.componentCode === code);

      const s1 = findComp("SERIES_1");
      const s2 = findComp("SERIES_2");
      const intComp = findComp("INTERNAL");
      const assign = findComp("ASSIGNMENT");
      const att = findComp("ATTENDANCE");

      return {
        id: match?.id,
        code: sub.subjectCode,
        name: sub.subjectName,
        credits: sub.credits,
        creditsConfirmed: true,
        creditSource: sub.creditSource,
        type: match?.type ?? "theory",
        internalMark: intComp?.marksObtained ?? match?.internalMark ?? null,
        internalMax: intComp?.maximumMarks ?? match?.internalMax ?? scheme.internalMax,
        series1: s1?.marksObtained ?? match?.series1 ?? null,
        series1Max: s1?.maximumMarks ?? match?.series1Max ?? scheme.seriesMax,
        series2: s2?.marksObtained ?? match?.series2 ?? null,
        series2Max: s2?.maximumMarks ?? match?.series2Max ?? scheme.seriesMax,
        assignmentMark: assign?.marksObtained ?? match?.assignmentMark ?? null,
        assignmentMax: assign?.maximumMarks ?? match?.assignmentMax ?? scheme.assignmentMax,
        attendanceMark: att?.marksObtained ?? match?.attendanceMark ?? null,
        attendanceMax: att?.maximumMarks ?? match?.attendanceMax ?? scheme.attendanceMax,
        expectedExternal: match?.expectedExternal ?? null,
        externalMax: match?.externalMax ?? scheme.externalMax,
        externalPassMin: match?.externalPassMin ?? scheme.externalPassMin,
        components: sub.components,
      };
    });

    const res = await saveCurrentSemesterBatchAction({
      semesterNumber: d.currentSemester,
      subjects: subjectsToSave,
    });
    setImSaving(false);
    if (!res.success) {
      setImMsg({ ok: false, text: res.error ?? "Failed to save mapped marks." });
      return;
    }
    setImExtraction(null);
    setImFile(null);
    setActionMsg({
      ok: true,
      text: `Saved verified assessment components for Semester ${d.currentSemester}.`,
    });
    d.reload();
  }

  if (isReal && d.currentSemester == null) {
    return (
      <Card>
        <EmptyState
          title="Current semester not configured"
          message="Set your current semester and academic profile first so GradePath can load the right curriculum subjects, preceding verified results, and SGPA/CGPA predictions."
          action={
            onGoProfile ? (
              <button
                type="button"
                className="btn"
                style={{ padding: "11px 22px", fontSize: 13.5 }}
                onClick={onGoProfile}
              >
                Configure Academic Profile →
              </button>
            ) : undefined
          }
        />
      </Card>
    );
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Header banner */}
      <div style={{ borderRadius: 28, padding: "22px 26px", background: "linear-gradient(120deg,#cdd1ff,#ece3f7 55%,#f9dfe3)", boxShadow: "var(--raise)", border: "1px solid #fff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
          <div>
            <span style={{ display: "inline-block", padding: "4px 12px", borderRadius: 99, background: "rgba(255,255,255,.7)", fontSize: 12, fontWeight: 600, color: "var(--violet)", marginBottom: 8 }}>
              In Progress · Estimate Only
            </span>
            <h2 style={{ fontFamily: "var(--font-manrope),sans-serif", fontSize: 24, fontWeight: 800, color: "var(--ink)", margin: 0 }}>
              {d.currentSemester != null ? `Semester ${d.currentSemester}` : "Current Semester"}
            </h2>
            <p style={{ margin: "4px 0 0", color: "#5a4f78", fontSize: 13 }}>
              {d.programme ?? "Programme not set"}{d.university ? ` · ${d.university.split(" (")[0]}` : ""}
            </p>
          </div>
          <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: semPred.sgpa != null ? 24 : 14, color: "var(--violet)" }}>
                {semPred.sgpa != null ? semPred.sgpa.toFixed(2) : "Insufficient data"}
              </div>
              <div style={{ fontSize: 11, color: "#5a4f78" }}>
                Predicted SGPA ({semPred.predictedCount}/{semPred.totalSubjects})
              </div>
            </div>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: projectedCgpa != null ? 24 : 14, color: "#3d7a5b" }}>
                {projectedCgpa != null ? projectedCgpa.toFixed(2) : "Pending"}
              </div>
              <div style={{ fontSize: 11, color: "#5a4f78" }}>Projected CGPA</div>
            </div>
          </div>
        </div>
      </div>

      {/* Scheme Config & Add Subject Controls */}
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, color: "var(--ink)" }}>
              Assessment Scheme &amp; Subjects
            </div>
            <div style={{ fontSize: 12, color: "var(--mute)" }}>
              Internal /{scheme.internalMax} · {scheme.seriesCount} Series (/{scheme.seriesMax}) · External /{scheme.externalMax} (Pass ≥ {scheme.externalPassMin})
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="btn-soft" style={{ padding: "8px 14px", fontSize: 12.5 }} onClick={() => setShowScheme((v) => !v)}>
              {showScheme ? "Hide Scheme" : "Configure Scheme"}
            </button>
            {isReal && (
              <button type="button" className="btn" style={{ padding: "8px 16px", fontSize: 12.5 }} onClick={() => setShowAdd((v) => !v)}>
                {showAdd ? "Close Form" : "+ Add Subject"}
              </button>
            )}
          </div>
        </div>

        {showScheme && (
          <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--lav)", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10 }}>
            <div>
              <label style={lbl}>Series Exams</label>
              <select className="field" value={scheme.seriesCount} onChange={(e) => setScheme((s) => ({ ...s, seriesCount: Number(e.target.value) as 1 | 2 }))}>
                <option value={1}>1 Series</option>
                <option value={2}>2 Series</option>
              </select>
            </div>
            <div>
              <label style={lbl}>Series Max</label>
              <input type="number" className="field" value={scheme.seriesMax} onChange={(e) => setScheme((s) => ({ ...s, seriesMax: Number(e.target.value) || 30 }))} />
            </div>
            <div>
              <label style={lbl}>Internal Max</label>
              <input
                type="number"
                className="field"
                value={scheme.internalMax}
                onChange={(e) => {
                  const intMax = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                  const extMax = Math.max(0, 100 - intMax);
                  setScheme((s) => ({
                    ...s,
                    internalMax: intMax,
                    externalMax: extMax,
                    externalPassMin: Math.round(extMax * 0.4),
                  }));
                }}
              />
            </div>
            <div>
              <label style={lbl}>External Max (100 − Int)</label>
              <input
                type="number"
                className="field"
                value={scheme.externalMax}
                onChange={(e) => {
                  const extMax = Math.max(0, Number(e.target.value) || 0);
                  setScheme((s) => ({
                    ...s,
                    externalMax: extMax,
                    externalPassMin: Math.round(extMax * 0.4),
                  }));
                }}
              />
            </div>
            <div>
              <label style={lbl}>External Pass Min</label>
              <input type="number" className="field" value={scheme.externalPassMin} onChange={(e) => setScheme((s) => ({ ...s, externalPassMin: Number(e.target.value) || 40 }))} />
            </div>
          </div>
        )}

        {isReal && showAdd && (
          <form onSubmit={handleAddSubject} style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid var(--lav)", display: "grid", gap: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
              <div>
                <label style={lbl}>Subject Code *</label>
                <input className="field" value={newCode} onChange={(e) => setNewCode(e.target.value)} placeholder="e.g. CST301" required />
              </div>
              <div>
                <label style={lbl}>Subject Name *</label>
                <input className="field" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Formal Languages" required />
              </div>
              <div>
                <label style={lbl}>Credits *</label>
                <input type="number" step="0.5" min={0.5} className="field" value={newCredits} onChange={(e) => setNewCredits(e.target.value)} required />
              </div>
              <div>
                <label style={lbl}>Internal (/{scheme.internalMax})</label>
                <input type="number" min={0} max={scheme.internalMax} className="field" value={newInternal} onChange={(e) => setNewInternal(e.target.value)} />
              </div>
              <div>
                <label style={lbl}>Series 1 (/{scheme.seriesMax})</label>
                <input type="number" min={0} max={scheme.seriesMax} className="field" value={newSeries1} onChange={(e) => setNewSeries1(e.target.value)} />
              </div>
              {scheme.seriesCount === 2 && (
                <div>
                  <label style={lbl}>Series 2 (/{scheme.seriesMax})</label>
                  <input type="number" min={0} max={scheme.seriesMax} className="field" value={newSeries2} onChange={(e) => setNewSeries2(e.target.value)} />
                </div>
              )}
              <div>
                <label style={lbl}>Assignment (/{scheme.assignmentMax})</label>
                <input type="number" min={0} max={scheme.assignmentMax} className="field" value={newAssignment} onChange={(e) => setNewAssignment(e.target.value)} />
              </div>
              <div>
                <label style={lbl}>Exp. External (/{scheme.externalMax})</label>
                <input type="number" min={0} max={scheme.externalMax} className="field" value={newExpectedExt} onChange={(e) => setNewExpectedExt(e.target.value)} />
              </div>
            </div>
            <div>
              <button type="submit" className="btn" style={{ padding: "10px 20px", fontSize: 13 }} disabled={adding}>
                {adding ? "Saving…" : "Save Subject"}
              </button>
            </div>
          </form>
        )}

        {actionMsg && (
          <div style={{
            marginTop: 12, padding: "10px 14px", borderRadius: 12, fontSize: 12.5, fontWeight: 600,
            background: actionMsg.ok ? "#dcefe5" : "#fde8e8",
            color: actionMsg.ok ? "#3d7a5b" : "#c0392b",
          }}>
            {actionMsg.text}
          </div>
        )}
      </Card>

      <Card>
        <SectionHeader
          title={`Subjects & Internal Marks · Semester ${d.currentSemester ?? ""}`}
          sub="Expand any subject to edit marks or explore expected external scenarios (estimates only)"
          action={mode === "demo" ? <DemoBadge /> : undefined}
        />
        {subjects.length === 0 ? (
          <EmptyState
            title={`No subjects added for Semester ${d.currentSemester ?? ""}`}
            message="Click '+ Add Subject' above or upload an internal marksheet below to populate your current semester subjects."
          />
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {subjects.map((sub) => (
              <SubjectCard
                key={sub.id ?? sub.code}
                sub={sub}
                isReal={isReal}
                scheme={scheme}
                onSave={handleUpdateSubject}
                onDelete={handleDeleteSubject}
                onPreviewExternal={(c, v) =>
                  setPreviewOverrides((prev) => ({ ...prev, [c]: v }))
                }
              />
            ))}
          </div>
        )}
      </Card>

      {/* Internal Marksheet Upload & Extraction (Real Mode) */}
      {isReal && d.currentSemester != null && (
        <Card topBorderColor="var(--acad-1)">
          <SectionHeader
            title={`Upload Internal Marksheet (Semester ${d.currentSemester})`}
            sub="Upload a PDF or image of your internal/sessional marksheet to extract and map marks to your Semester subjects"
          />
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              onChange={(e) => {
                setImFile(e.target.files?.[0] ?? null);
                setImMsg(null);
              }}
              style={{ fontSize: 13 }}
            />
            <button
              type="button"
              className="btn"
              style={{ padding: "9px 18px", fontSize: 13, opacity: !imFile || imExtracting ? 0.6 : 1 }}
              disabled={!imFile || imExtracting}
              onClick={handleExtractInternalMarksheet}
            >
              {imExtracting ? "Extracting…" : "Extract & Map Marks"}
            </button>
          </div>

          {imMsg && (
            <div style={{
              marginTop: 12, padding: "10px 14px", borderRadius: 12, fontSize: 12.5, fontWeight: 600,
              background: imMsg.ok ? "#dcefe5" : "#fde8e8",
              color: imMsg.ok ? "#3d7a5b" : "#c0392b",
            }}>
              {imMsg.text}
            </div>
          )}

          {imExtraction && (
            <div style={{ marginTop: 16, display: "grid", gap: 14 }}>
              {/* Category summary & missing Internal Marks warning */}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--mute)" }}>Extracted categories:</span>
                {imExtraction.presentCategories.map((cat) => (
                  <span key={cat} style={{ padding: "3px 10px", borderRadius: 99, fontSize: 11, fontWeight: 700, background: "var(--lav)", color: "var(--violet)" }}>
                    {cat}
                  </span>
                ))}
              </div>

              {!imExtraction.hasInternalMarks && (
                <div style={{
                  padding: "10px 14px", borderRadius: 12, fontSize: 12.5, fontWeight: 600,
                  background: "#fef3c7", color: "#92400e", border: "1px solid rgba(217,119,6,.3)",
                }}>
                  Internal Marks were not found in this uploaded file (only {imExtraction.presentCategories.join(", ")} detected).
                  No Internal Marks were invented — upload your Internal Marks report or add an Internal Marks component manually below.
                </div>
              )}

              {/* Grouped Review Table */}
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <thead>
                    <tr style={{ textAlign: "left", color: "var(--mute)", borderBottom: "1px solid var(--lav)" }}>
                      <th style={{ padding: "6px 6px" }}>Subject Code</th>
                      <th style={{ padding: "6px 6px" }}>Subject</th>
                      <th style={{ padding: "6px 6px" }}>Component</th>
                      <th style={{ padding: "6px 6px" }}>Maximum Marks</th>
                      <th style={{ padding: "6px 6px" }}>Obtained Marks</th>
                      <th style={{ padding: "6px 6px" }}>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {imExtraction.subjects.map((sub, sIdx) => (
                      <>
                        {/* Subject Group Header */}
                        <tr key={`hdr-${sIdx}`} style={{ background: "var(--pearl)", borderTop: "1.5px solid var(--lav)" }}>
                          <td style={{ padding: "8px 6px" }}>
                            <input
                              className="field"
                              style={{ width: 95, padding: "4px 7px", fontSize: 12, fontWeight: 700 }}
                              value={sub.subjectCode}
                              onChange={(e) =>
                                setImExtraction((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        subjects: prev.subjects.map((s, i) =>
                                          i === sIdx ? { ...s, subjectCode: e.target.value } : s
                                        ),
                                      }
                                    : prev
                                )
                              }
                            />
                          </td>
                          <td style={{ padding: "8px 6px" }}>
                            <input
                              className="field"
                              style={{ minWidth: 170, padding: "4px 7px", fontSize: 12, fontWeight: 700 }}
                              value={sub.subjectName}
                              onChange={(e) =>
                                setImExtraction((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        subjects: prev.subjects.map((s, i) =>
                                          i === sIdx ? { ...s, subjectName: e.target.value } : s
                                        ),
                                      }
                                    : prev
                                )
                              }
                            />
                          </td>
                          <td colSpan={3} style={{ padding: "8px 6px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--mute)" }}>Credits:</span>
                              <input
                                type="number"
                                step="0.5"
                                min={0}
                                className="field"
                                style={{
                                  width: 64, padding: "4px 7px", fontSize: 12, fontWeight: 700,
                                  borderColor: sub.credits > 0 ? "var(--lav)" : "#c0392b",
                                }}
                                value={sub.credits || ""}
                                placeholder="Req"
                                onChange={(e) =>
                                  setImExtraction((prev) =>
                                    prev
                                      ? {
                                          ...prev,
                                          subjects: prev.subjects.map((s, i) =>
                                            i === sIdx
                                              ? {
                                                  ...s,
                                                  credits: Number(e.target.value) || 0,
                                                  creditsConfirmed: (Number(e.target.value) || 0) > 0,
                                                }
                                              : s
                                          ),
                                        }
                                      : prev
                                  )
                                }
                              />
                              <span style={{
                                fontSize: 10.5, fontWeight: 700, padding: "2px 8px", borderRadius: 99,
                                background: sub.creditSource === "curriculum" ? "#dcefe5" : sub.credits > 0 ? "var(--lav)" : "#fde8e8",
                                color: sub.creditSource === "curriculum" ? "#3d7a5b" : sub.credits > 0 ? "var(--violet)" : "#c0392b",
                              }}>
                                {sub.creditSource === "curriculum"
                                  ? "From Curriculum"
                                  : sub.credits > 0
                                  ? "Manual"
                                  : "Confirm Credits"}
                              </span>
                            </div>
                          </td>
                          <td colSpan={2} style={{ padding: "8px 6px", textAlign: "right" }}>
                            <button
                              type="button"
                              className="btn-soft"
                              style={{ padding: "4px 10px", fontSize: 11 }}
                              onClick={() =>
                                setImExtraction((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        subjects: prev.subjects.map((s, i) =>
                                          i === sIdx
                                            ? {
                                                ...s,
                                                components: [
                                                  ...s.components,
                                                  {
                                                    category: "Internal Marks" as AssessmentCategory,
                                                    componentName: "Internal Marks",
                                                    componentCode: "INTERNAL",
                                                    maximumMarks: scheme.internalMax,
                                                    marksObtained: null,
                                                    status: "missing",
                                                  },
                                                ],
                                              }
                                            : s
                                        ),
                                      }
                                    : prev
                                )
                              }
                            >
                              + Add Component
                            </button>
                          </td>
                        </tr>

                        {/* Component rows */}
                        {sub.components.map((comp, cIdx) => (
                          <tr key={`cmp-${sIdx}-${cIdx}`} style={{ borderBottom: "1px solid rgba(230,224,245,.4)" }}>
                            <td style={{ padding: "6px 6px", color: "var(--mute)" }}>↳ {comp.category}</td>
                            <td style={{ padding: "6px 6px", color: "var(--mute)" }}>{sub.subjectName}</td>
                            <td style={{ padding: "6px 6px" }}>
                              <input
                                className="field"
                                style={{ width: 150, padding: "4px 7px", fontSize: 12 }}
                                value={comp.componentName}
                                onChange={(e) =>
                                  setImExtraction((prev) =>
                                    prev
                                      ? {
                                          ...prev,
                                          subjects: prev.subjects.map((s, i) =>
                                            i === sIdx
                                              ? {
                                                  ...s,
                                                  components: s.components.map((c, j) =>
                                                    j === cIdx ? { ...c, componentName: e.target.value } : c
                                                  ),
                                                }
                                              : s
                                          ),
                                        }
                                      : prev
                                  )
                                }
                              />
                            </td>
                            <td style={{ padding: "6px 6px" }}>
                              <input
                                type="number"
                                className="field"
                                style={{ width: 70, padding: "4px 7px", fontSize: 12 }}
                                value={comp.maximumMarks ?? ""}
                                onChange={(e) =>
                                  setImExtraction((prev) =>
                                    prev
                                      ? {
                                          ...prev,
                                          subjects: prev.subjects.map((s, i) =>
                                            i === sIdx
                                              ? {
                                                  ...s,
                                                  components: s.components.map((c, j) =>
                                                    j === cIdx
                                                      ? {
                                                          ...c,
                                                          maximumMarks: e.target.value === "" ? null : Number(e.target.value),
                                                        }
                                                      : c
                                                  ),
                                                }
                                              : s
                                          ),
                                        }
                                      : prev
                                  )
                                }
                              />
                            </td>
                            <td style={{ padding: "6px 6px" }}>
                              <input
                                type="number"
                                className="field"
                                style={{ width: 70, padding: "4px 7px", fontSize: 12 }}
                                value={comp.marksObtained ?? ""}
                                onChange={(e) =>
                                  setImExtraction((prev) =>
                                    prev
                                      ? {
                                          ...prev,
                                          subjects: prev.subjects.map((s, i) =>
                                            i === sIdx
                                              ? {
                                                  ...s,
                                                  components: s.components.map((c, j) =>
                                                    j === cIdx
                                                      ? {
                                                          ...c,
                                                          marksObtained: e.target.value === "" ? null : Number(e.target.value),
                                                          status: e.target.value === "" ? "missing" : "present",
                                                        }
                                                      : c
                                                  ),
                                                }
                                              : s
                                          ),
                                        }
                                      : prev
                                  )
                                }
                              />
                            </td>
                            <td style={{ padding: "6px 6px" }}>
                              <span style={{
                                padding: "2px 8px", borderRadius: 99, fontSize: 10.5, fontWeight: 700,
                                background: comp.marksObtained != null ? "#dcefe5" : "#fef3c7",
                                color: comp.marksObtained != null ? "#3d7a5b" : "#92400e",
                              }}>
                                {comp.marksObtained != null ? "Extracted" : "Missing"}
                              </span>
                            </td>
                            <td style={{ padding: "6px 6px" }}>
                              <button
                                type="button"
                                onClick={() =>
                                  setImExtraction((prev) =>
                                    prev
                                      ? {
                                          ...prev,
                                          subjects: prev.subjects.map((s, i) =>
                                            i === sIdx
                                              ? {
                                                  ...s,
                                                  components: s.components.filter((_, j) => j !== cIdx),
                                                }
                                              : s
                                          ),
                                        }
                                      : prev
                                  )
                                }
                                style={{ background: "none", border: 0, color: "#c0392b", cursor: "pointer", fontWeight: 700 }}
                                aria-label="Remove component"
                              >
                                ✕
                              </button>
                            </td>
                          </tr>
                        ))}
                      </>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" className="btn" style={{ padding: "9px 18px", fontSize: 13 }} onClick={handleSaveMappedInternals} disabled={imSaving}>
                  {imSaving ? "Saving…" : `Confirm & Save Semester ${d.currentSemester} Marks`}
                </button>
                <button type="button" className="btn-soft" style={{ padding: "9px 16px", fontSize: 13 }} onClick={() => setImExtraction(null)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

const lbl: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 700,
  color: "var(--mute)",
  display: "block",
  marginBottom: 4,
  textTransform: "uppercase",
};
