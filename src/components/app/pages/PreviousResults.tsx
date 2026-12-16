"use client";

import { useState } from "react";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import DemoBadge from "@/components/ui/DemoBadge";
import ProgressBar from "@/components/ui/ProgressBar";
import MarksheetUploads from "./MarksheetUploads";
import { SEMESTERS, SUBJECT_RECORDS, GRADE_COLORS, fmt } from "@/lib/demoData";

export default function PreviousResults() {
  const [openSem, setOpenSem] = useState<number | null>(5);

  return (
    <div style={{ display:"grid", gap:18 }}>
      {/* Summary row */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14 }}>
        {[
          { label:"Semesters completed", val:"5", color:"var(--violet)", bg:"var(--lav)" },
          { label:"Total credits earned", val:`${SEMESTERS.reduce((a,s)=>a+s.credits,0)}`, color:"#3d7a5b", bg:"#dcefe5" },
          { label:"Current CGPA", val:fmt(SEMESTERS.reduce((a,s)=>a+s.sgpa*s.credits,0)/SEMESTERS.reduce((a,s)=>a+s.credits,0)), color:"var(--ink)", bg:"var(--pearl)" },
        ].map(r => (
          <div key={r.label} style={{ padding:"16px 18px", borderRadius:20, background:r.bg, boxShadow:"var(--raise)", border:"1px solid #fff" }}>
            <div style={{ fontSize:11, fontWeight:600, color:"var(--mute)", textTransform:"uppercase", letterSpacing:".04em" }}>{r.label}</div>
            <div style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:28, color:r.color, marginTop:4 }}>{r.val}</div>
          </div>
        ))}
      </div>

      {/* Semester accordion */}
      {SEMESTERS.map(sem => {
        const subjects = SUBJECT_RECORDS.filter(s => s.sem === sem.sem);
        const isOpen = openSem === sem.sem;

        return (
          <Card key={sem.sem} style={{ padding:0, overflow:"hidden" }}>
            {/* Header */}
            <button
              onClick={() => setOpenSem(isOpen ? null : sem.sem)}
              style={{
                display:"flex", width:"100%", alignItems:"center", gap:16,
                padding:"18px 22px", background:"none", border:0, cursor:"pointer",
                textAlign:"left",
              }}
            >
              <div style={{ width:44, height:44, borderRadius:14, background:"var(--lav)", display:"grid", placeItems:"center", flexShrink:0, boxShadow:"var(--inset)" }}>
                <span style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:14, color:"var(--violet)" }}>S{sem.sem}</span>
              </div>
              <div style={{ flex:1 }}>
                <div style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:16, color:"var(--ink)" }}>
                  Semester {sem.sem}
                </div>
                <div style={{ fontSize:12, color:"var(--mute)" }}>{sem.credits} credits · {subjects.length} subjects</div>
              </div>
              <div style={{ textAlign:"right" }}>
                <div style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:24, color:"var(--violet)" }}>{fmt(sem.sgpa)}</div>
                <div style={{ fontSize:11, color:"var(--mute)" }}>SGPA</div>
              </div>
              <div style={{ marginLeft:8 }}>
                <ProgressBar value={sem.sgpa/10} color="var(--peri)" height={6} animated={false} />
              </div>
              <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="var(--mute)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
                style={{ transform: isOpen ? "rotate(180deg)" : "none", transition:"transform .2s", flexShrink:0 }}>
                <path d="M6 9l6 6 6-6"/>
              </svg>
            </button>

            {/* Subject table */}
            {isOpen && (
              <div style={{ borderTop:"1px solid var(--lav)", padding:"4px 0 12px" }}>
                <div style={{ padding:"8px 22px 4px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <span style={{ fontSize:11, fontWeight:700, color:"var(--mute)", textTransform:"uppercase", letterSpacing:".04em" }}>Subjects</span>
                  <DemoBadge />
                </div>
                <div style={{ overflowX:"auto" }}>
                  <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
                    <thead>
                      <tr>
                        {["Code","Subject","Credits","Grade","Grade Points"].map(h => (
                          <th key={h} style={{ textAlign:"left", padding:"6px 22px", fontSize:11, fontWeight:700, color:"var(--mute)", textTransform:"uppercase", letterSpacing:".04em" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {subjects.map(s => (
                        <tr key={s.code} style={{ borderTop:"1px solid rgba(230,224,245,.4)" }}>
                          <td style={{ padding:"10px 22px", fontFamily:"var(--font-manrope),sans-serif", fontWeight:700, fontSize:12, color:"var(--mute)" }}>{s.code}</td>
                          <td style={{ padding:"10px 22px", fontWeight:600, color:"var(--ink)", maxWidth:240 }}>{s.name}</td>
                          <td style={{ padding:"10px 22px", color:"var(--mute)" }}>{s.credits}</td>
                          <td style={{ padding:"10px 22px" }}>
                            <span style={{
                              display:"inline-block", padding:"2px 10px", borderRadius:99, fontSize:12, fontWeight:700,
                              background:`${GRADE_COLORS[s.grade]}22`, color:GRADE_COLORS[s.grade],
                              border:`1px solid ${GRADE_COLORS[s.grade]}55`,
                            }}>{s.grade}</span>
                          </td>
                          <td style={{ padding:"10px 22px", fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, color:GRADE_COLORS[s.grade] }}>{s.gradePoint}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </Card>
        );
      })}

      <p style={{ fontSize:12, color:"var(--mute)" }}>
        These are demonstration results. Enter your actual marks to see real calculations.
      </p>

      {/* ── Marksheet upload section (live — uses real Supabase) ── */}
      <MarksheetUploads />
    </div>
  );
}
