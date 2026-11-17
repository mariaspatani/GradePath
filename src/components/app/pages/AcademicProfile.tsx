"use client";

import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import RingChart from "@/components/ui/RingChart";
import ProgressBar from "@/components/ui/ProgressBar";
import {
  CURRENT_CGPA, DEFAULT_TARGET, DONE_CREDITS, SEMESTERS, fmt,
} from "@/lib/demoData";

const TOTAL_CREDITS = 180; // typical KTU B.Tech total

export default function AcademicProfile() {
  const completionRatio = DONE_CREDITS / TOTAL_CREDITS;

  return (
    <div style={{ display:"grid", gap:18 }}>
      {/* Profile hero */}
      <div style={{ borderRadius:28, padding:"28px 32px", background:"linear-gradient(120deg,#cdd1ff,#ece3f7 55%,#f9dfe3)", boxShadow:"var(--raise)", border:"1px solid #fff", display:"flex", gap:28, alignItems:"center", flexWrap:"wrap" }}>
        {/* Avatar */}
        <div style={{ width:80, height:80, borderRadius:24, background:"linear-gradient(135deg,var(--peri),var(--rose))", boxShadow:"var(--raise)", display:"grid", placeItems:"center", flexShrink:0 }}>
          <span style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:28, color:"#fff" }}>A</span>
        </div>
        <div style={{ flex:1 }}>
          <h2 style={{ fontFamily:"var(--font-manrope),sans-serif", fontSize:28, fontWeight:800, color:"var(--ink)", margin:0 }}>Anjali</h2>
          <p style={{ margin:"4px 0 0", color:"#5a4f78", fontSize:14 }}>B.Tech Computer Science &amp; Engineering · KTU</p>
          <p style={{ margin:"2px 0 0", color:"#5a4f78", fontSize:13 }}>Semester 6 · Demonstration data</p>
        </div>
        <RingChart progress={CURRENT_CGPA/10} color1="var(--peri)" color2="var(--rose)" centerLabel={fmt(CURRENT_CGPA)} centerSub="CGPA" size={140}/>
      </div>

      {/* Stats grid */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:14 }}>
        {[
          { label:"Current CGPA",       val:fmt(CURRENT_CGPA), color:"var(--violet)", bg:"var(--lav)" },
          { label:"Target CGPA",        val:fmt(DEFAULT_TARGET,1), color:"#3d7a5b", bg:"#dcefe5" },
          { label:"Semesters done",     val:"5 / 8", color:"var(--ink)", bg:"var(--pearl)" },
          { label:"Credits completed",  val:`${DONE_CREDITS}`, color:"var(--ink)", bg:"var(--pearl)" },
          { label:"Remaining credits",  val:`${TOTAL_CREDITS-DONE_CREDITS}`, color:"#8a6118", bg:"#fbebc8" },
          { label:"Best SGPA",          val:fmt(Math.max(...SEMESTERS.map(s=>s.sgpa))), color:"var(--violet)", bg:"var(--lav)" },
        ].map(r => (
          <div key={r.label} style={{ padding:"16px 18px", borderRadius:20, background:r.bg, boxShadow:"var(--raise)", border:"1px solid #fff" }}>
            <div style={{ fontSize:11, fontWeight:600, color:"var(--mute)", textTransform:"uppercase", letterSpacing:".04em" }}>{r.label}</div>
            <div style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:24, color:r.color, marginTop:4 }}>{r.val}</div>
          </div>
        ))}
      </div>

      {/* Programme progress */}
      <Card>
        <SectionHeader title="Programme Progress" sub="Overall B.Tech completion" />
        <div style={{ marginBottom:14 }}>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:13, fontWeight:600, color:"var(--mute)", marginBottom:6 }}>
            <span>Credits completed</span>
            <span style={{ color:"var(--violet)" }}>{DONE_CREDITS} / {TOTAL_CREDITS} ({Math.round(completionRatio*100)}%)</span>
          </div>
          <ProgressBar value={completionRatio} color="var(--peri)" height={14} />
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(8,1fr)", gap:6 }}>
          {Array.from({length:8},(_,i)=>i+1).map(sem => {
            const done = sem <= SEMESTERS.length;
            const inProgress = sem === SEMESTERS.length+1;
            return (
              <div key={sem} style={{ padding:"10px 6px", borderRadius:14, textAlign:"center", border:"1.5px solid", background: done?"var(--lav)":inProgress?"#fbebc8":"var(--pearl)", borderColor: done?"var(--peri)":inProgress?"#E3B25C":"var(--lav)" }}>
                <div style={{ fontSize:10, fontWeight:700, color:"var(--mute)" }}>S{sem}</div>
                {done && <div style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:13, color:"var(--violet)", marginTop:2 }}>{fmt(SEMESTERS[sem-1].sgpa)}</div>}
                {inProgress && <div style={{ fontSize:9, color:"#8a6118", fontWeight:600, marginTop:2 }}>Live</div>}
                {!done && !inProgress && <div style={{ fontSize:9, color:"var(--mute)", marginTop:2 }}>—</div>}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Academic details */}
      <Card>
        <SectionHeader title="Academic Details" />
        <div style={{ display:"grid", gap:10 }}>
          {[
            { label:"Programme", val:"B.Tech Computer Science & Engineering" },
            { label:"University", val:"APJ Abdul Kalam Technological University (KTU)" },
            { label:"Regulation", val:"KTU 2019 Scheme" },
            { label:"Current semester", val:"Semester 6" },
            { label:"Academic year", val:"2023–24" },
          ].map(r=>(
            <div key={r.label} style={{ display:"flex", gap:16, padding:"10px 14px", borderRadius:14, background:"var(--pearl)", boxShadow:"var(--inset)", justifyContent:"space-between" }}>
              <span style={{ fontSize:13, fontWeight:600, color:"var(--mute)" }}>{r.label}</span>
              <span style={{ fontSize:13, fontWeight:600, color:"var(--ink)", textAlign:"right" }}>{r.val}</span>
            </div>
          ))}
        </div>
        <p style={{ fontSize:12, color:"var(--mute)", marginTop:12 }}>This is demonstration data. Configure your actual profile in Settings.</p>
      </Card>
    </div>
  );
}
