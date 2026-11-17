"use client";

import { useState } from "react";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import ProgressBar from "@/components/ui/ProgressBar";
import { GRADE_TABLE, GRADE_COLORS, fmt } from "@/lib/demoData";

interface SubjectEntry {
  id: number;
  name: string;
  credits: number;
  grade: string;
}

const GRADES = Object.keys(GRADE_TABLE);

let idCounter = 5;

const DEFAULT_SUBJECTS: SubjectEntry[] = [
  { id:1, name:"Subject 1", credits:4, grade:"A" },
  { id:2, name:"Subject 2", credits:4, grade:"B+" },
  { id:3, name:"Subject 3", credits:3, grade:"A+" },
  { id:4, name:"Lab 1",     credits:2, grade:"S" },
];

export default function SGPACalculator() {
  const [subjects, setSubjects] = useState<SubjectEntry[]>(DEFAULT_SUBJECTS);

  const update = (id: number, field: keyof SubjectEntry, value: string | number) =>
    setSubjects(prev => prev.map(s => s.id === id ? {...s, [field]:value} : s));

  const addRow = () => {
    idCounter++;
    setSubjects(prev => [...prev, { id:idCounter, name:`Subject ${idCounter}`, credits:3, grade:"A" }]);
  };

  const remove = (id: number) => setSubjects(prev => prev.filter(s => s.id !== id));

  const totalCredits = subjects.reduce((a,s) => a + (Number(s.credits)||0), 0);
  const totalPoints  = subjects.reduce((a,s) => a + (GRADE_TABLE[s.grade]??0) * (Number(s.credits)||0), 0);
  const sgpa = totalCredits > 0 ? totalPoints / totalCredits : 0;

  const gradeFreq: Record<string,number> = {};
  subjects.forEach(s => { if(s.grade) gradeFreq[s.grade] = (gradeFreq[s.grade]??0)+1; });

  return (
    <div style={{ display:"grid", gap:18 }}>
      {/* Result banner */}
      <div style={{ borderRadius:28, padding:"22px 28px", background:"linear-gradient(120deg,#cdd1ff,#ece3f7 55%,#f9dfe3)", boxShadow:"var(--raise)", border:"1px solid #fff", display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:16 }}>
        <div>
          <span style={{ display:"inline-block", padding:"4px 12px", borderRadius:99, background:"rgba(255,255,255,.7)", fontSize:12, fontWeight:600, color:"var(--violet)", marginBottom:8 }}>Live calculation</span>
          <div style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:"clamp(44px,8vw,80px)", lineHeight:1, letterSpacing:"-0.04em", color:"var(--violet)" }}>
            {fmt(sgpa)}
          </div>
          <div style={{ fontSize:14, color:"#5a4f78", marginTop:4 }}>Calculated SGPA</div>
        </div>
        <div style={{ display:"flex", gap:20 }}>
          <div style={{ textAlign:"center" }}>
            <div style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:28, color:"var(--ink)" }}>{totalCredits}</div>
            <div style={{ fontSize:12, color:"#5a4f78" }}>Total credits</div>
          </div>
          <div style={{ textAlign:"center" }}>
            <div style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:28, color:"var(--ink)" }}>{subjects.length}</div>
            <div style={{ fontSize:12, color:"#5a4f78" }}>Subjects</div>
          </div>
        </div>
      </div>

      {/* Entry table */}
      <Card>
        <SectionHeader title="Subject Marks Entry" action={
          <button onClick={addRow} className="btn" style={{ padding:"8px 16px", fontSize:13 }}>+ Add subject</button>
        } />

        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
            <thead>
              <tr>
                {["Subject name","Credits","Grade","Grade points",""].map(h => (
                  <th key={h} style={{ textAlign:"left", padding:"6px 10px", fontSize:11, fontWeight:700, color:"var(--mute)", textTransform:"uppercase", letterSpacing:".04em", borderBottom:"1px solid var(--lav)" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {subjects.map(s => {
                const gp = GRADE_TABLE[s.grade] ?? 0;
                return (
                  <tr key={s.id} style={{ borderTop:"1px solid rgba(230,224,245,.4)" }}>
                    <td style={{ padding:"8px 10px" }}>
                      <input value={s.name} onChange={e=>update(s.id,"name",e.target.value)}
                        style={{ border:"1px solid var(--lav)", borderRadius:10, padding:"6px 10px", fontSize:13, color:"var(--ink)", background:"#fff", width:"100%", outline:"none" }} />
                    </td>
                    <td style={{ padding:"8px 10px" }}>
                      <input type="number" min={1} max={6} value={s.credits}
                        onChange={e=>update(s.id,"credits",Number(e.target.value))}
                        style={{ border:"1px solid var(--lav)", borderRadius:10, padding:"6px 10px", fontSize:13, color:"var(--ink)", background:"#fff", width:70, outline:"none", textAlign:"center" }} />
                    </td>
                    <td style={{ padding:"8px 10px" }}>
                      <select value={s.grade} onChange={e=>update(s.id,"grade",e.target.value)}
                        style={{ border:"1px solid var(--lav)", borderRadius:10, padding:"6px 10px", fontSize:13, color:GRADE_COLORS[s.grade]??"var(--ink)", background:"#fff", fontWeight:700, outline:"none" }}>
                        {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </td>
                    <td style={{ padding:"8px 10px", fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:16, color:GRADE_COLORS[s.grade]??"var(--ink)" }}>
                      {gp}
                    </td>
                    <td style={{ padding:"8px 10px" }}>
                      {subjects.length > 1 && (
                        <button onClick={()=>remove(s.id)} style={{ background:"none", border:0, color:"#E7A9B8", cursor:"pointer", fontSize:16, padding:"0 4px" }}>✕</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Credit breakdown */}
        <div style={{ marginTop:18, padding:"14px 16px", borderRadius:16, background:"var(--pearl)", boxShadow:"var(--inset)" }}>
          <div style={{ fontSize:12, fontWeight:700, color:"var(--mute)", marginBottom:10, textTransform:"uppercase", letterSpacing:".04em" }}>Credit breakdown</div>
          <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
            {subjects.map(s => {
              const gp = GRADE_TABLE[s.grade] ?? 0;
              return (
                <div key={s.id} style={{ padding:"6px 12px", borderRadius:12, background:`${GRADE_COLORS[s.grade]??'#aaa'}18`, border:`1px solid ${GRADE_COLORS[s.grade]??'#aaa'}44`, fontSize:12 }}>
                  <span style={{ fontWeight:700, color:"var(--ink)" }}>{s.name}</span>
                  <span style={{ color:"var(--mute)" }}> · {s.credits} cr · {gp} GP</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* SGPA progress */}
        <div style={{ marginTop:16 }}>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:"var(--mute)", marginBottom:5 }}>
            <span>SGPA</span><span style={{ fontWeight:700, color:"var(--violet)" }}>{fmt(sgpa)} / 10</span>
          </div>
          <ProgressBar value={sgpa/10} color="var(--peri)" height={12} />
        </div>

        <p style={{ fontSize:12, color:"var(--mute)", marginTop:12 }}>
          SGPA = Σ(grade points × credits) ÷ Σ(credits). This calculator uses the standard grade-point scale; configure KTU-specific rules in Settings.
        </p>
      </Card>
    </div>
  );
}
