"use client";

import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import ProgressBar from "@/components/ui/ProgressBar";
import {
  CURRENT_CGPA, DEFAULT_TARGET, DONE_CREDITS,
  DONE_POINTS, PROJ_CREDITS, REM_CREDITS, fmt,
} from "@/lib/demoData";

export default function TargetOverview() {
  const totalRem = REM_CREDITS + PROJ_CREDITS;
  const need = (DEFAULT_TARGET * (DONE_CREDITS + totalRem) - DONE_POINTS) / totalRem;
  const achievable = need <= 10;
  const progress = Math.min(CURRENT_CGPA / DEFAULT_TARGET, 1);

  const rows = [
    { label:"Current CGPA", value:fmt(CURRENT_CGPA), color:"#3d7a5b", bg:"#dcefe5", tag:"Verified" },
    { label:"Target CGPA",  value:fmt(DEFAULT_TARGET,1), color:"var(--violet)", bg:"var(--lav)", tag:"Goal" },
    { label:"Completed credits", value:`${DONE_CREDITS}`, color:"var(--ink)", bg:"var(--pearl)", tag:null },
    { label:"Remaining credits", value:`${totalRem}`, color:"var(--ink)", bg:"var(--pearl)", tag:null },
    { label:"Required avg SGPA", value:fmt(need), color:achievable?"#3d7a5b":"#c0392b", bg:achievable?"#dcefe5":"#fde8e8", tag:achievable?"Achievable":"Revise target" },
  ];

  return (
    <Card>
      <SectionHeader title="Target CGPA Overview" />

      {/* Visual progress bar */}
      <div style={{ marginBottom:20 }}>
        <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:"var(--mute)", marginBottom:6 }}>
          <span>CGPA progress toward target</span>
          <span style={{ fontWeight:700, color:"var(--violet)" }}>{Math.round(progress*100)}%</span>
        </div>
        <ProgressBar value={progress} color="var(--peri)" height={12} />
        <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, color:"var(--mute)", marginTop:4 }}>
          <span>0</span>
          <span>{DEFAULT_TARGET} target</span>
          <span>10</span>
        </div>
      </div>

      {/* Stats grid */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
        {rows.map(r => (
          <div key={r.label} style={{
            padding:"12px 14px", borderRadius:16,
            background:r.bg, border:"1px solid rgba(255,255,255,.7)",
          }}>
            <div style={{ fontSize:11, color:"var(--mute)", fontWeight:600, textTransform:"uppercase", letterSpacing:".04em" }}>{r.label}</div>
            <div style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:22, color:r.color, marginTop:2 }}>{r.value}</div>
            {r.tag && <div style={{ fontSize:11, color:r.color, fontWeight:600, marginTop:3 }}>{r.tag}</div>}
          </div>
        ))}
      </div>
    </Card>
  );
}
