"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  saveCurrentPredictionAction,
  saveCurrentSemesterBatchAction,
  saveCurrentSubjectAction,
  type ExtractedInternalSubject,
  type InternalMarksheetExtraction,
  type SavedPredictionSubject,
} from "@/lib/actions/academicActions";
import { listScenarios } from "@/lib/data";
import type { Scenario as DbScenario } from "@/lib/database.types";
import type { AssessmentCategory, CurrentSubject } from "@/lib/types";

interface SavedPredictionItem {
  id: string;
  name: string;
  semesterNumber: number;
  predictedSgpa: number;
  projectedCgpa: number | null;
  totalCredits: number;
  savedAt: string;
  subjects: SavedPredictionSubject[];
}

const DEMO_PRED_KEY = "gradepath_demo_predictions_v1";
const IM_MAX_BYTES = 10 * 1024 * 1024;
const IM_ALLOWED_MIME = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function toSavedPredictionItem(sc: DbScenario): SavedPredictionItem | null {
  if (sc.engine_version !== "current-sem-prediction-v1") return null;
  const out = sc.output_snapshot as Record<string, unknown> | null;
  if (!out || typeof out.predictedSgpa !== "number") return null;
  return {
    id: sc.id,
    name: sc.name,
    semesterNumber: Number(out.semesterNumber ?? 1),
    predictedSgpa: Number(out.predictedSgpa),
    projectedCgpa: typeof out.projectedCgpa === "number" ? out.projectedCgpa : null,
    totalCredits: Number(out.totalCredits ?? 0),
    savedAt: String(out.savedAt ?? sc.updated_at ?? sc.created_at),
    subjects: Array.isArray(out.subjects)
      ? (out.subjects as SavedPredictionSubject[])
      : [],
  };
}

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
  const [imPreviewUrl, setImPreviewUrl] = useState<string | null>(null);
  const [imDragging, setImDragging] = useState(false);
  const [imExtracting, setImExtracting] = useState(false);
  const [imSaving, setImSaving] = useState(false);
  const [imExtraction, setImExtraction] = useState<InternalMarksheetExtraction | null>(null);
  const [imMsg, setImMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const imInputRef = useRef<HTMLInputElement>(null);

  // Saved predictions state
  const [savedPredictions, setSavedPredictions] = useState<SavedPredictionItem[]>([]);
  const [activePredId, setActivePredId] = useState<string | null>(null);
  const [savingPred, setSavingPred] = useState(false);
  const [predMsg, setPredMsg] = useState<{ ok: boolean; text: string } | null>(null);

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

  // Load saved prediction history (Real Mode -> Supabase, Demo Mode -> localStorage)
  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!isReal) {
        try {
          const raw = window.localStorage.getItem(DEMO_PRED_KEY);
          if (raw && active) {
            const parsed = JSON.parse(raw) as SavedPredictionItem[];
            if (Array.isArray(parsed)) setSavedPredictions(parsed);
          }
        } catch {
          // ignore storage errors
        }
        return;
      }
      const res = await listScenarios();
      if (!active || res.error || !res.data) return;
      const items = res.data
        .map(toSavedPredictionItem)
        .filter((x): x is SavedPredictionItem => x !== null);
      setSavedPredictions(items);
      if (items.length > 0 && !activePredId) {
        setActivePredId(items[0].id);
      }
    };
    Promise.resolve().then(load);
    return () => {
      active = false;
    };
  }, [isReal, activePredId]);

  useEffect(() => {
    return () => {
      if (imPreviewUrl) URL.revokeObjectURL(imPreviewUrl);
    };
  }, [imPreviewUrl]);

  function pickImFile(candidate: File | null | undefined) {
    if (!candidate) return;
    setImMsg(null);
    if (candidate.size === 0) {
      setImMsg({ ok: false, text: "Selected file is empty." });
      return;
    }
    if (candidate.size > IM_MAX_BYTES) {
      setImMsg({
        ok: false,
        text: `“${candidate.name}” is ${formatBytes(candidate.size)} — maximum allowed size is 10 MB.`,
      });
      return;
    }
    const low = candidate.name.toLowerCase();
    const extOk = /\.(pdf|png|jpg|jpeg|webp)$/.test(low);
    if (!extOk && candidate.type && !IM_ALLOWED_MIME.has(candidate.type)) {
      setImMsg({
        ok: false,
        text: "Unsupported file format. Please upload a PDF, PNG, JPG, or JPEG file.",
      });
      return;
    }
    if (imPreviewUrl) URL.revokeObjectURL(imPreviewUrl);
    setImFile(candidate);
    if (candidate.type.startsWith("image/") || candidate.type === "application/pdf") {
      setImPreviewUrl(URL.createObjectURL(candidate));
    } else {
      setImPreviewUrl(null);
    }
  }

  function removeImFile() {
    if (imPreviewUrl) URL.revokeObjectURL(imPreviewUrl);
    setImFile(null);
    setImPreviewUrl(null);
    setImMsg(null);
    if (imInputRef.current) imInputRef.current.value = "";
  }

  async function handleSavePrediction(asNew = false) {
    setPredMsg(null);
    if (subjects.length === 0) {
      setPredMsg({ ok: false, text: "Add current-semester subjects before saving a prediction." });
      return;
    }

    const incomplete = semPred.evaluations.filter((e) => e.status !== "predicted");
    if (incomplete.length > 0 || semPred.sgpa == null) {
      const missingDesc = incomplete
        .slice(0, 4)
        .map((e) => `${e.code} (${e.statusLabel})`)
        .join(", ");
      setPredMsg({
        ok: false,
        text: `Cannot save complete prediction — missing marks for ${incomplete.length} subject${incomplete.length === 1 ? "" : "s"}: ${missingDesc}${incomplete.length > 4 ? "…" : ""}.`,
      });
      return;
    }

    const semNum = d.currentSemester ?? 1;
    const savedSubjects: SavedPredictionSubject[] = semPred.predictions.map((p) => ({
      code: p.code,
      name: p.name,
      credits: p.credits,
      internalObtained: p.internalObtained,
      internalMax: p.internalMax,
      expectedExternal: p.expectedExternal,
      externalMax: p.externalMax,
      totalObtained: p.totalObtained,
      totalMax: p.totalMax,
      predictedGrade: p.predictedGrade,
      predictedGradePoint: p.predictedGradePoint,
    }));

    if (!isReal) {
      const now = new Date().toISOString();
      const targetId = !asNew && activePredId ? activePredId : `demo-pred-${Date.now()}`;
      const newItem: SavedPredictionItem = {
        id: targetId,
        name: `Semester ${semNum} Prediction (Demo)`,
        semesterNumber: semNum,
        predictedSgpa: semPred.sgpa,
        projectedCgpa,
        totalCredits: semPred.totalCredits,
        savedAt: now,
        subjects: savedSubjects,
      };
      const updated = [newItem, ...savedPredictions.filter((p) => p.id !== targetId)];
      setSavedPredictions(updated);
      setActivePredId(targetId);
      try {
        window.localStorage.setItem(DEMO_PRED_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
      setPredMsg({ ok: true, text: "Demo prediction saved locally (estimate only)." });
      return;
    }

    setSavingPred(true);
    const res = await saveCurrentPredictionAction({
      semesterNumber: semNum,
      predictedSgpa: semPred.sgpa,
      projectedCgpa,
      totalCredits: semPred.totalCredits,
      subjects: savedSubjects,
      rawSubjects: subjects,
      scenarioId: asNew ? null : activePredId,
    });
    setSavingPred(false);

    if (!res.success) {
      setPredMsg({ ok: false, text: res.error });
      return;
    }

    setActivePredId(res.scenarioId);
    const newItem: SavedPredictionItem = {
      id: res.scenarioId,
      name: `Semester ${semNum} Prediction`,
      semesterNumber: semNum,
      predictedSgpa: semPred.sgpa,
      projectedCgpa,
      totalCredits: semPred.totalCredits,
      savedAt: res.savedAt,
      subjects: savedSubjects,
    };
    setSavedPredictions((prev) => [newItem, ...prev.filter((p) => p.id !== res.scenarioId)]);
    setPredMsg({
      ok: true,
      text: asNew
        ? "New prediction snapshot saved to your account."
        : "Prediction updated and saved to your account.",
    });
    d.reload();
  }

  function handleRestorePrediction(item: SavedPredictionItem) {
    const nextOverrides: Record<string, number | null> = {};
    for (const s of item.subjects) {
      nextOverrides[s.code] = s.expectedExternal;
    }
    setPreviewOverrides(nextOverrides);
    setActivePredId(item.id);
    setPredMsg({
      ok: true,
      text: `Restored expected external marks from ${new Date(item.savedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.`,
    });
  }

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

        {/* Prominent Save Prediction bar */}
        {subjects.length > 0 && (
          <div style={{
            marginTop: 18, paddingTop: 16, borderTop: "1px solid var(--lav)",
            display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12,
          }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--ink)" }}>
                Save Current Semester Prediction (Estimate Only)
              </div>
              <div style={{ fontSize: 12, color: "var(--mute)" }}>
                {savedPredictions[0]
                  ? `Last saved: ${new Date(savedPredictions[0].savedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}`
                  : "No saved prediction yet for this semester."}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {activePredId && (
                <button
                  type="button"
                  className="btn-soft"
                  style={{ padding: "10px 16px", fontSize: 13 }}
                  disabled={savingPred}
                  onClick={() => handleSavePrediction(true)}
                >
                  Save as New Snapshot
                </button>
              )}
              <button
                type="button"
                className="btn"
                style={{ padding: "10px 22px", fontSize: 13.5 }}
                disabled={savingPred}
                onClick={() => handleSavePrediction(false)}
              >
                {savingPred
                  ? "Saving…"
                  : activePredId
                  ? "Update & Save Prediction"
                  : "Save Prediction"}
              </button>
            </div>
          </div>
        )}

        {predMsg && (
          <div style={{
            marginTop: 12, padding: "10px 14px", borderRadius: 12, fontSize: 12.5, fontWeight: 600,
            background: predMsg.ok ? "#dcefe5" : "#fde8e8",
            color: predMsg.ok ? "#3d7a5b" : "#c0392b",
          }}>
            {predMsg.text}
          </div>
        )}
      </Card>

      {/* Prediction History */}
      {savedPredictions.length > 0 && (
        <Card>
          <SectionHeader
            title="Saved Prediction History"
            sub="Estimates only — official verified semester results are never modified"
          />
          <div style={{ display: "grid", gap: 10 }}>
            {savedPredictions.map((item) => (
              <div key={item.id} style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                gap: 12, padding: "12px 16px", borderRadius: 14, background: "var(--pearl)",
                boxShadow: "var(--inset)", flexWrap: "wrap",
              }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--ink)" }}>
                    {item.name}
                    <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 99, background: "var(--lav)", color: "var(--violet)" }}>
                      Estimate
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--mute)", marginTop: 2 }}>
                    Saved {new Date(item.savedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                    {" · "}SGPA: <b>{item.predictedSgpa.toFixed(2)}</b>
                    {item.projectedCgpa != null && (
                      <> · Projected CGPA: <b>{item.projectedCgpa.toFixed(2)}</b></>
                    )}
                    {" · "}{item.subjects.length} subjects
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-soft"
                  style={{ padding: "7px 14px", fontSize: 12 }}
                  onClick={() => handleRestorePrediction(item)}
                >
                  Restore Marks
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Internal Marksheet Upload & Extraction (Real Mode) */}
      {isReal && d.currentSemester != null && (
        <Card topBorderColor="var(--acad-1)">
          <SectionHeader
            title={`Upload Internal Marksheet (Semester ${d.currentSemester})`}
            sub="Upload your internal or sessional marksheet — extracted marks are reviewed before saving"
          />

          <input
            ref={imInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp"
            style={{ display: "none" }}
            onChange={(e) => pickImFile(e.target.files?.[0])}
          />

          {!imFile ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setImDragging(true);
              }}
              onDragLeave={() => setImDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setImDragging(false);
                pickImFile(e.dataTransfer.files?.[0]);
              }}
              onClick={() => !imExtracting && imInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") imInputRef.current?.click();
              }}
              style={{
                border: `2px dashed ${imDragging ? "var(--acad-1)" : "rgba(79,70,229,.3)"}`,
                borderRadius: 20,
                padding: "28px 18px",
                textAlign: "center",
                cursor: "pointer",
                background: imDragging
                  ? "rgba(237,233,254,.65)"
                  : "linear-gradient(180deg, rgba(237,233,254,.35), rgba(237,233,254,.12))",
                transition: "all .18s ease",
              }}
            >
              <div style={{
                width: 52, height: 52, borderRadius: 16, margin: "0 auto 12px",
                display: "grid", placeItems: "center", color: "var(--acad-1)",
                background: "#fff", boxShadow: "0 8px 20px -6px rgba(79,70,229,.3)",
              }}>
                <svg viewBox="0 0 24 24" width={26} height={26} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" />
                  <path d="M4 16v2.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V16" />
                </svg>
              </div>
              <div style={{ fontWeight: 700, fontSize: 15, color: "var(--ink)" }}>
                Drag &amp; drop your internal marksheet here
              </div>
              <div style={{ fontSize: 12.5, color: "var(--mute)", marginTop: 4 }}>
                Supported formats: <b>PDF, PNG, JPG, JPEG</b> · Max size: <b>10 MB</b>
              </div>
              <div style={{ marginTop: 14 }}>
                <button
                  type="button"
                  className="btn-soft"
                  style={{ padding: "8px 18px", fontSize: 13 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    imInputRef.current?.click();
                  }}
                >
                  Browse Files
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              <div style={{
                display: "flex", alignItems: "center", gap: 12, padding: "12px 14px",
                borderRadius: 16, background: "#fff", border: "1px solid var(--lav)", boxShadow: "var(--inset)",
                flexWrap: "wrap",
              }}>
                <div style={{
                  width: 42, height: 42, borderRadius: 12, flexShrink: 0,
                  display: "grid", placeItems: "center", fontSize: 11, fontWeight: 800,
                  color: "#fff", background: "linear-gradient(135deg,var(--acad-1),var(--acad-2))",
                }}>
                  {imFile.name.split(".").pop()?.toUpperCase() || "FILE"}
                </div>
                <div style={{ flex: 1, minWidth: 160 }}>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--ink)" }}>{imFile.name}</div>
                  <div style={{ fontSize: 12, color: "var(--mute)" }}>
                    {formatBytes(imFile.size)} · Ready to extract
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-soft"
                  style={{ padding: "6px 12px", fontSize: 12 }}
                  disabled={imExtracting}
                  onClick={() => imInputRef.current?.click()}
                >
                  Replace
                </button>
                <button
                  type="button"
                  className="btn-soft"
                  style={{ padding: "6px 12px", fontSize: 12, color: "#c0392b" }}
                  disabled={imExtracting}
                  onClick={removeImFile}
                >
                  Remove
                </button>
              </div>

              {imPreviewUrl && imFile.type.startsWith("image/") && (
                <div style={{ borderRadius: 14, overflow: "hidden", border: "1px solid var(--lav)", maxHeight: 220, background: "var(--pearl)", textAlign: "center" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imPreviewUrl} alt="Marksheet preview" style={{ maxHeight: 220, maxWidth: "100%", objectFit: "contain" }} />
                </div>
              )}

              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn"
                  style={{ padding: "10px 22px", fontSize: 13.5, opacity: imExtracting ? 0.7 : 1 }}
                  disabled={imExtracting}
                  onClick={handleExtractInternalMarksheet}
                >
                  {imExtracting ? "Uploading & Extracting Marks…" : "Upload & Extract Marks"}
                </button>
              </div>

              {imExtracting && (
                <div style={{ height: 7, borderRadius: 99, background: "var(--lav)", overflow: "hidden" }}>
                  <div style={{
                    height: "100%", width: "65%", borderRadius: 99,
                    background: "linear-gradient(90deg,var(--acad-1),var(--acad-2))",
                  }} />
                </div>
              )}
            </div>
          )}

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
