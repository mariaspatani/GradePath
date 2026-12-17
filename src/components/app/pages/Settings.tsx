"use client";

import { useState } from "react";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import { useAppMode } from "@/lib/context/AppModeContext";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import {
  updateProfile,
  getAcademicProfile,
  updateAcademicProfile,
} from "@/lib/data";

export default function Settings() {
  const { mode, setMode, user, signOut } = useAppMode();
  const d = useAcademicData();
  const isReal = mode === "real";

  const [name, setName] = useState(d.studentName ?? "");
  const [semester, setSemester] = useState(
    d.currentSemester != null ? String(d.currentSemester) : ""
  );
  const [regulation, setRegulation] = useState("");
  const [totalCredits, setTotalCredits] = useState(
    d.totalProgrammeCredits != null ? String(d.totalProgrammeCredits) : ""
  );
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Real mode persists the two fields the schema actually stores — the profile
  // display name (profiles.display_name) and the current semester
  // (student_academic_profiles.current_semester) — through the shared data
  // layer. Demo mode has no backend, so it only demonstrates the saved state.
  const save = async () => {
    setError(null);
    if (!isReal) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      return;
    }

    setSaving(true);
    try {
      const trimmed = name.trim();
      const { error: profileError } = await updateProfile({
        display_name: trimmed.length > 0 ? trimmed : null,
      });
      if (profileError) {
        setError(profileError);
        return;
      }

      const sem = Number(semester);
      if (Number.isInteger(sem) && sem >= 1 && sem <= 20 && sem !== d.currentSemester) {
        const { data: academic, error: academicError } = await getAcademicProfile();
        if (academicError || !academic) {
          d.reload();
          setError(
            "Your name was saved. Academic records must exist before the current semester can be updated."
          );
          return;
        }
        const { error: semesterError } = await updateAcademicProfile(academic.id, {
          current_semester: sem,
        });
        if (semesterError) {
          d.reload();
          setError(semesterError);
          return;
        }
      }

      d.reload();
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width:"100%", padding:"10px 14px", borderRadius:14,
    border:"1.5px solid var(--lav)", background:"#fff",
    fontSize:14, color:"var(--ink)", boxShadow:"var(--inset)", outline:"none",
  };

  const selectStyle: React.CSSProperties = { ...inputStyle, cursor:"pointer" };

  return (
    <div style={{ display:"grid", gap:18 }}>
      {/* Academic profile */}
      <Card>
        <SectionHeader title="Academic Profile" sub="Your personal and programme information" />
        <div style={{ display:"grid", gap:14 }}>
          <div>
            <label style={{ fontSize:13, fontWeight:600, color:"var(--mute)", display:"block", marginBottom:6 }}>Name</label>
            <input value={name} onChange={e=>setName(e.target.value)} style={inputStyle} placeholder="Your name" />
          </div>
          <div>
            <label style={{ fontSize:13, fontWeight:600, color:"var(--mute)", display:"block", marginBottom:6 }}>Programme</label>
            <input defaultValue={d.programme ?? ""} style={inputStyle} placeholder="Programme name" />
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
            <div>
              <label style={{ fontSize:13, fontWeight:600, color:"var(--mute)", display:"block", marginBottom:6 }}>KTU Regulation</label>
              <select value={regulation} onChange={e=>setRegulation(e.target.value)} style={selectStyle}>
                <option value="">Not set</option>
                <option value="2019">2019 Scheme</option>
                <option value="2015">2015 Scheme</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize:13, fontWeight:600, color:"var(--mute)", display:"block", marginBottom:6 }}>Total programme credits</label>
              <input type="number" value={totalCredits} onChange={e=>setTotalCredits(e.target.value)} style={inputStyle} placeholder="Not available" />
            </div>
          </div>
          <div>
            <label style={{ fontSize:13, fontWeight:600, color:"var(--mute)", display:"block", marginBottom:6 }}>Current semester</label>
            <select value={semester} onChange={e=>setSemester(e.target.value)} style={selectStyle}>
              <option value="">Not set</option>
              {[1,2,3,4,5,6,7,8].map(s=><option key={s} value={s}>Semester {s}</option>)}
            </select>
          </div>
        </div>
        {isReal && (
          <p style={{ fontSize:12, color:"var(--mute)", marginTop:14, lineHeight:1.6 }}>
            Your name and current semester are saved to your account. Programme,
            regulation, credit totals and goal values are shown from your records
            and are not synced to your account yet.
          </p>
        )}
      </Card>

      {/* Goals */}
      <Card>
        <SectionHeader title="Academic Goals" />
        <div style={{ display:"grid", gap:14 }}>
          <div>
            <label style={{ fontSize:13, fontWeight:600, color:"var(--mute)", display:"block", marginBottom:6 }}>Target CGPA</label>
            <input type="number" defaultValue={d.targetCgpa != null ? String(d.targetCgpa) : ""} min="0" max="10" step="0.1" placeholder="Not set" style={inputStyle} />
          </div>
          <div>
            <label style={{ fontSize:13, fontWeight:600, color:"var(--mute)", display:"block", marginBottom:6 }}>Target graduation year</label>
            <input placeholder="Not set" style={inputStyle} />
          </div>
        </div>
      </Card>

      {/* KTU academic rules notice */}
      <Card>
        <SectionHeader title="Academic Rules Configuration" />
        <div style={{ padding:"14px 16px", borderRadius:16, background:"#fbebc8", border:"1px solid #E3B25C66" }}>
          <div style={{ display:"flex", gap:10, alignItems:"flex-start" }}>
            <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="#8a6118" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink:0, marginTop:2 }}>
              <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01"/>
            </svg>
            <div>
              <div style={{ fontWeight:700, fontSize:13, color:"#8a6118", marginBottom:4 }}>KTU-specific rules not yet configured</div>
              <div style={{ fontSize:12, color:"#8a6118", lineHeight:1.6 }}>
                GradePath currently uses a standard credit-weighted average (CGPA = Σ(SGPA×credits) ÷ Σ credits). Official KTU regulations — including grace marks, arrear policies, and regulation-specific grade tables — will be added in a future update. All calculations are estimates only.
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Data management */}
      <Card>
        <SectionHeader title="Data Management" />
        <div style={{ display:"grid", gap:14 }}>

          {/* ── Mode toggle ── */}
          <div style={{ padding:"16px 18px", borderRadius:16, background:"var(--pearl)", boxShadow:"var(--inset)" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:16, flexWrap:"wrap" }}>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:700, fontSize:14, color:"var(--ink)", marginBottom:4 }}>
                  Demo Mode
                </div>
                <div style={{ fontSize:12, color:"var(--mute)", lineHeight:1.5 }}>
                  {mode === "demo"
                    ? "Currently showing sample data. No real records are read or written."
                    : "Currently using your real student data from Supabase."}
                </div>
              </div>
              {/* Toggle switch */}
              <button
                onClick={() => {
                  if (mode === "demo") {
                    setMode("real");
                  } else {
                    setMode("demo");
                  }
                }}
                style={{
                  width: 52, height: 28, borderRadius: 99,
                  background: mode === "demo" ? "var(--peri)" : "var(--lav)",
                  border: 0, cursor: "pointer",
                  position: "relative", flexShrink: 0,
                  transition: "background .2s",
                  boxShadow: "var(--inset)",
                }}
                aria-label="Toggle demo mode"
                role="switch"
                aria-checked={mode === "demo"}
              >
                <span style={{
                  position: "absolute",
                  top: 3, left: mode === "demo" ? 26 : 3,
                  width: 22, height: 22, borderRadius: 99,
                  background: "#fff",
                  boxShadow: "0 1px 4px rgba(0,0,0,.18)",
                  transition: "left .2s",
                  display: "block",
                }} />
              </button>
            </div>

            {/* Status pills */}
            <div style={{ display:"flex", gap:8, marginTop:12, flexWrap:"wrap" }}>
              <span style={{
                padding:"3px 10px", borderRadius:99, fontSize:11, fontWeight:700,
                background: mode === "demo" ? "#fbebc8" : "#dcefe5",
                color: mode === "demo" ? "#8a6118" : "#3d7a5b",
                border: mode === "demo" ? "1px dashed #e3b25c" : "1px solid #7faf9644",
              }}>
                {mode === "demo" ? "Demo mode ON" : "Real mode ON"}
              </span>
              <span style={{ padding:"3px 10px", borderRadius:99, fontSize:11, fontWeight:700, background:"var(--lav)", color:"var(--violet)" }}>
                {mode === "demo"
                  ? "demoData.ts"
                  : user ? `Signed in as ${user.email ?? "student"}` : "Not signed in"}
              </span>
            </div>
          </div>

          {/* ── Supabase status ── */}
          <div style={{ padding:"12px 14px", borderRadius:16, background:"var(--pearl)", boxShadow:"var(--inset)", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <div>
              <div style={{ fontWeight:700, fontSize:13, color:"var(--ink)" }}>Supabase backend</div>
              <div style={{ fontSize:12, color:"var(--mute)" }}>
                {user ? "Connected and authenticated." : "Connected — sign in to use real data."}
              </div>
            </div>
            <span style={{ padding:"4px 12px", borderRadius:99, fontSize:11, fontWeight:700, whiteSpace:"nowrap",
              background: user ? "#dcefe5" : "var(--lav)",
              color: user ? "#3d7a5b" : "var(--violet)",
            }}>
              {user ? "Authenticated" : "Not signed in"}
            </span>
          </div>

          {/* ── Sign out (real mode only) ── */}
          {mode === "real" && user && (
            <div style={{ display:"flex", justifyContent:"flex-end" }}>
              <button
                onClick={signOut}
                style={{
                  padding:"9px 20px", borderRadius:12,
                  background:"rgba(192,57,43,.08)", color:"#c0392b",
                  border:"1px solid rgba(192,57,43,.25)", cursor:"pointer",
                  fontSize:13, fontWeight:600,
                }}
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </Card>

      {/* Save button */}
      <div style={{ display:"flex", justifyContent:"flex-end", alignItems:"center", gap:12, flexWrap:"wrap" }}>
        {error && <span style={{ fontSize:13, fontWeight:600, color:"#c0392b", marginRight:"auto" }}>{error}</span>}
        {saved && <span style={{ display:"flex", alignItems:"center", fontSize:13, fontWeight:600, color:"#3d7a5b", gap:6 }}>
          <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
          Saved
        </span>}
        <button onClick={save} disabled={saving} className="btn" style={{ padding:"12px 28px", opacity: saving ? .7 : 1, cursor: saving ? "wait" : "pointer" }}>
          {saving ? "Saving…" : "Save settings"}
        </button>
      </div>
    </div>
  );
}
