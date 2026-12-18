"use client";

import { useEffect, useState, type FormEvent } from "react";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import RingChart from "@/components/ui/RingChart";
import ProgressBar from "@/components/ui/ProgressBar";
import EmptyState from "@/components/ui/EmptyState";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import { useAppMode } from "@/lib/context/AppModeContext";
import { fmt } from "@/lib/demoData";
import {
  createAcademicProfile,
  getAcademicProfile,
  listCurriculumVersions,
  listDepartments,
  listProgrammes,
  listRegulations,
  listUniversities,
  updateAcademicProfile,
} from "@/lib/data";
import type {
  CurriculumVersion,
  Department,
  Programme,
  Regulation,
  University,
} from "@/lib/database.types";

const NA = "Not available";
const TOTAL_SEMESTERS = 8;

export default function AcademicProfile() {
  const d = useAcademicData();
  const { mode } = useAppMode();
  const isReal = mode === "real";

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Reference lists from Supabase (when available)
  const [universities, setUniversities] = useState<University[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [regulations, setRegulations] = useState<Regulation[]>([]);
  const [curricula, setCurricula] = useState<CurriculumVersion[]>([]);

  // Form fields
  const [universityName, setUniversityName] = useState(d.university ?? "");
  const [collegeName, setCollegeName] = useState(d.college ?? "");
  const [programmeName, setProgrammeName] = useState(d.programme ?? "");
  const [departmentName, setDepartmentName] = useState(d.department ?? "");
  const [regulationName, setRegulationName] = useState(d.regulation ?? "");
  const [curriculumId, setCurriculumId] = useState<string>("");
  const [admissionYear, setAdmissionYear] = useState(
    String(d.admissionYear ?? new Date().getFullYear())
  );
  const [currentSemester, setCurrentSemester] = useState(
    String(d.currentSemester ?? 1)
  );
  const [totalCredits, setTotalCredits] = useState(
    d.totalProgrammeCredits != null ? String(d.totalProgrammeCredits) : ""
  );
  const [targetCgpa, setTargetCgpa] = useState(
    d.targetCgpa != null ? String(d.targetCgpa) : ""
  );

  const openSetup = () => {
    setUniversityName(d.university ?? "");
    setCollegeName(d.college ?? "");
    setProgrammeName(d.programme ?? "");
    setDepartmentName(d.department ?? "");
    setRegulationName(d.regulation ?? "");
    setAdmissionYear(String(d.admissionYear ?? new Date().getFullYear()));
    setCurrentSemester(String(d.currentSemester ?? 1));
    setTotalCredits(d.totalProgrammeCredits != null ? String(d.totalProgrammeCredits) : "");
    setTargetCgpa(d.targetCgpa != null ? String(d.targetCgpa) : "");
    setSaveMsg(null);
    setEditing((v) => !v);
  };

  useEffect(() => {
    if (!isReal) return;
    let active = true;
    (async () => {
      const [uRes, pRes, depRes, regRes, curRes] = await Promise.all([
        listUniversities(),
        listProgrammes(),
        listDepartments(),
        listRegulations(),
        listCurriculumVersions(),
      ]);
      if (!active) return;
      if (uRes.data) setUniversities(uRes.data);
      if (pRes.data) setProgrammes(pRes.data);
      if (depRes.data) setDepartments(depRes.data);
      if (regRes.data) setRegulations(regRes.data);
      if (curRes.data) setCurricula(curRes.data);
    })();
    return () => {
      active = false;
    };
  }, [isReal]);

  async function handleSaveSetup(e: FormEvent) {
    e.preventDefault();
    if (!isReal) return;
    setSaveMsg(null);
    setSaving(true);

    const admNum = Number(admissionYear);
    const semNum = Number(currentSemester);
    const totNum = totalCredits.trim() ? Number(totalCredits) : null;
    const tgtNum = targetCgpa.trim() ? Number(targetCgpa) : null;

    if (!Number.isInteger(admNum) || admNum < 1990 || admNum > 2100) {
      setSaveMsg({ ok: false, text: "Admission year must be between 1990 and 2100." });
      setSaving(false);
      return;
    }
    if (!Number.isInteger(semNum) || semNum < 1 || semNum > 20) {
      setSaveMsg({ ok: false, text: "Current semester must be between 1 and 20." });
      setSaving(false);
      return;
    }
    if (totNum !== null && (!Number.isFinite(totNum) || totNum <= 0)) {
      setSaveMsg({ ok: false, text: "Total programme credits must be greater than 0." });
      setSaving(false);
      return;
    }
    if (tgtNum !== null && (!Number.isFinite(tgtNum) || tgtNum < 0 || tgtNum > 10)) {
      setSaveMsg({ ok: false, text: "Target CGPA must be between 0 and 10." });
      setSaving(false);
      return;
    }

    const payload = {
      curriculum_version_id: curriculumId || null,
      admission_year: admNum,
      current_semester: semNum,
      university_name: universityName.trim() || null,
      college_name: collegeName.trim() || null,
      programme_name: programmeName.trim() || null,
      department_name: departmentName.trim() || null,
      regulation_name: regulationName.trim() || null,
      total_credits: totNum,
      target_cgpa: tgtNum,
    };

    const existing = await getAcademicProfile();
    const res = existing.data
      ? await updateAcademicProfile(existing.data.id, payload)
      : await createAcademicProfile(payload);

    setSaving(false);
    if (res.error) {
      setSaveMsg({ ok: false, text: res.error });
      return;
    }
    setSaveMsg({ ok: true, text: "Academic profile saved." });
    setEditing(false);
    d.reload();
  }

  const total = d.totalProgrammeCredits;
  const completionRatio = total && total > 0 ? Math.min(d.doneCredits / total, 1) : 0;
  const bestSgpa = d.semesters.length > 0 ? Math.max(...d.semesters.map((s) => s.sgpa)) : null;
  const sgpaBySem = new Map(d.semesters.map((s) => [s.sem, s.sgpa]));
  const initial = (d.studentName ?? "S").trim().charAt(0).toUpperCase() || "S";

  const stats = [
    { label: "Current CGPA", val: d.currentCgpa != null ? fmt(d.currentCgpa) : NA, color: "var(--violet)", bg: "var(--lav)" },
    { label: "Target CGPA", val: d.targetCgpa != null ? fmt(d.targetCgpa, 2) : NA, color: "#3d7a5b", bg: "#dcefe5" },
    { label: "Semesters done", val: `${d.semesters.length}`, color: "var(--ink)", bg: "var(--pearl)" },
    { label: "Credits completed", val: `${d.doneCredits}`, color: "var(--ink)", bg: "var(--pearl)" },
    { label: "Remaining credits", val: total != null ? `${Math.max(total - d.doneCredits, 0)}` : NA, color: "#8a6118", bg: "#fbebc8" },
    { label: "Best SGPA", val: bestSgpa != null ? fmt(bestSgpa) : NA, color: "var(--violet)", bg: "var(--lav)" },
  ];

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Profile hero */}
      <div style={{ borderRadius: 28, padding: "28px 32px", background: "linear-gradient(120deg,#cdd1ff,#ece3f7 55%,#f9dfe3)", boxShadow: "var(--raise)", border: "1px solid #fff", display: "flex", gap: 28, alignItems: "center", flexWrap: "wrap" }}>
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
            {d.regulation ? ` · ${d.regulation}` : ""}
          </p>
          {isReal && (
            <button
              type="button"
              className="btn-soft"
              style={{ marginTop: 12, padding: "8px 16px", fontSize: 12.5 }}
              onClick={openSetup}
            >
              {editing ? "Close Setup" : d.programme || d.university ? "Edit Academic Setup" : "Set Up Academic Profile"}
            </button>
          )}
        </div>
        {d.currentCgpa != null && (
          <RingChart progress={d.currentCgpa / 10} color1="var(--peri)" color2="var(--rose)" centerLabel={fmt(d.currentCgpa)} centerSub="CGPA" size={140} />
        )}
      </div>

      {/* Real Mode Academic & Programme Setup Form */}
      {isReal && editing && (
        <Card topBorderColor="var(--acad-1)">
          <SectionHeader
            title="Academic & Programme Setup"
            sub="Select from verified university records or enter your programme details"
          />
          <form onSubmit={handleSaveSetup} style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              <div>
                <label style={lbl}>University</label>
                <input
                  className="field"
                  list="univ-options"
                  value={universityName}
                  onChange={(e) => setUniversityName(e.target.value)}
                  placeholder="e.g. APJ Abdul Kalam Technological University (KTU)"
                />
                <datalist id="univ-options">
                  {universities.map((u) => (
                    <option key={u.id} value={`${u.name} (${u.short_name})`} />
                  ))}
                </datalist>
              </div>
              <div>
                <label style={lbl}>College / Institution</label>
                <input
                  className="field"
                  value={collegeName}
                  onChange={(e) => setCollegeName(e.target.value)}
                  placeholder="Your college name"
                />
              </div>
              <div>
                <label style={lbl}>Programme</label>
                <input
                  className="field"
                  list="prog-options"
                  value={programmeName}
                  onChange={(e) => setProgrammeName(e.target.value)}
                  placeholder="e.g. B.Tech Computer Science & Engineering"
                />
                <datalist id="prog-options">
                  {programmes.map((p) => (
                    <option key={p.id} value={p.name} />
                  ))}
                </datalist>
              </div>
              <div>
                <label style={lbl}>Department</label>
                <input
                  className="field"
                  list="dept-options"
                  value={departmentName}
                  onChange={(e) => setDepartmentName(e.target.value)}
                  placeholder="e.g. Computer Science & Engineering"
                />
                <datalist id="dept-options">
                  {departments.map((dep) => (
                    <option key={dep.id} value={dep.name} />
                  ))}
                </datalist>
              </div>
              <div>
                <label style={lbl}>Regulation / Scheme</label>
                <input
                  className="field"
                  list="reg-options"
                  value={regulationName}
                  onChange={(e) => setRegulationName(e.target.value)}
                  placeholder="e.g. 2019 Scheme / 2024 Scheme"
                />
                <datalist id="reg-options">
                  {regulations.map((r) => (
                    <option key={r.id} value={`${r.code} – ${r.title}`} />
                  ))}
                </datalist>
              </div>
              {curricula.length > 0 && (
                <div>
                  <label style={lbl}>Published Curriculum</label>
                  <select
                    className="field"
                    value={curriculumId}
                    onChange={(e) => setCurriculumId(e.target.value)}
                  >
                    <option value="">Custom / None selected</option>
                    {curricula.map((c) => (
                      <option key={c.id} value={c.id}>
                        Batch {c.batch_year} (v{c.version})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label style={lbl}>Admission Year</label>
                <input
                  type="number"
                  className="field"
                  min={1990}
                  max={2100}
                  value={admissionYear}
                  onChange={(e) => setAdmissionYear(e.target.value)}
                  required
                />
              </div>
              <div>
                <label style={lbl}>Current Semester</label>
                <input
                  type="number"
                  className="field"
                  min={1}
                  max={20}
                  value={currentSemester}
                  onChange={(e) => setCurrentSemester(e.target.value)}
                  required
                />
              </div>
              <div>
                <label style={lbl}>Total Programme Credits</label>
                <input
                  type="number"
                  className="field"
                  min={1}
                  step="0.5"
                  value={totalCredits}
                  onChange={(e) => setTotalCredits(e.target.value)}
                  placeholder="e.g. 160 or 180"
                />
              </div>
              <div>
                <label style={lbl}>Target CGPA</label>
                <input
                  type="number"
                  className="field"
                  min={0}
                  max={10}
                  step="0.05"
                  value={targetCgpa}
                  onChange={(e) => setTargetCgpa(e.target.value)}
                  placeholder="e.g. 8.5"
                />
              </div>
            </div>

            {saveMsg && (
              <div style={{
                padding: "10px 14px", borderRadius: 12, fontSize: 13, fontWeight: 600,
                background: saveMsg.ok ? "#dcefe5" : "#fde8e8",
                color: saveMsg.ok ? "#3d7a5b" : "#c0392b",
              }}>
                {saveMsg.text}
              </div>
            )}

            <div style={{ display: "flex", gap: 10 }}>
              <button type="submit" className="btn" style={{ padding: "10px 22px", fontSize: 13.5 }} disabled={saving}>
                {saving ? "Saving…" : "Save Academic Profile"}
              </button>
              <button type="button" className="btn-soft" style={{ padding: "10px 18px", fontSize: 13.5 }} onClick={() => setEditing(false)}>
                Cancel
              </button>
            </div>
          </form>
        </Card>
      )}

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
            message="Set up your academic profile above and upload a marksheet or add your previous semester results to populate your profile."
          />
        </Card>
      ) : (
        <>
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

          <Card>
            <SectionHeader title="Academic Details" />
            <div style={{ display: "grid", gap: 10 }}>
              {[
                { label: "University", val: d.university ?? NA },
                { label: "College", val: d.college ?? NA },
                { label: "Programme", val: d.programme ?? NA },
                { label: "Department", val: d.department ?? NA },
                { label: "Regulation / Scheme", val: d.regulation ?? NA },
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

const lbl: React.CSSProperties = {
  fontSize: 11.5,
  fontWeight: 700,
  color: "var(--mute)",
  display: "block",
  marginBottom: 5,
  textTransform: "uppercase",
  letterSpacing: ".04em",
};
