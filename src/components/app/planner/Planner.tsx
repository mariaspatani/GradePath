"use client";

import { useState } from "react";
import Card from "@/components/ui/Card";
import RingChart from "@/components/ui/RingChart";
import ProgressBar from "@/components/ui/ProgressBar";
import SectionHeader from "@/components/ui/SectionHeader";
import {
  DONE_CREDITS, DONE_POINTS, PROJ_SGPA, PROJ_CREDITS,
  REM_CREDITS, DEFAULT_TARGET, CURRENT_CGPA, SEMESTERS, fmt,
} from "@/lib/demoData";

// KTU-style credit distribution for remaining semesters
const REM_SEMESTERS = [
  { sem: 7, credits: 33 },
  { sem: 8, credits: 33 },
];

function calcNeed(target: number): number {
  const totalRem = REM_CREDITS + PROJ_CREDITS;
  return (target * (DONE_CREDITS + totalRem) - DONE_POINTS) / totalRem;
}

export default function Planner() {
  const [target, setTarget] = useState(DEFAULT_TARGET);
  const [inputVal, setInputVal] = useState(String(DEFAULT_TARGET));
  const [compareTargets] = useState([7.5, 8.0, 8.5, 9.0]);

  const totalRem = REM_CREDITS + PROJ_CREDITS;
  const need = calcNeed(target);
  const ok = need >= 0 && need <= 10;
  const currentPace = (DONE_POINTS + PROJ_SGPA * PROJ_CREDITS) / (DONE_CREDITS + PROJ_CREDITS);
  const onTrack = ok && need <= currentPace;

  let statusText = "Average SGPA required over remaining semesters.";
  let statusColor = "var(--mute)";
  if (!ok || need < 0) { statusText = "This target is not reachable."; statusColor = "#c0392b"; }
  else if (onTrack)    { statusText = "Your current pace already meets this target!"; statusColor = "#3d7a5b"; }

  const handleInput = (v: string) => {
    setInputVal(v);
    const n = parseFloat(v);
    if (!isNaN(n) && n >= 0 && n <= 10) setTarget(n);
  };

  return (
    <div style={{ display:"grid", gap:18 }}>
      {/* ── Main planner card ── */}
      <Card>
        <SectionHeader
          title="CGPA Target Planner"
          sub="Estimate only · credit-weighted average (demo) · KTU rules will apply"
        />

        {/* Stats row */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:24 }}>
          {[
            { label:"Current CGPA", val:fmt(CURRENT_CGPA), color:"var(--violet)", bg:"var(--lav)" },
            { label:"Completed credits", val:`${DONE_CREDITS}`, color:"var(--ink)", bg:"var(--pearl)" },
            { label:"Remaining credits", val:`${totalRem}`, color:"var(--ink)", bg:"var(--pearl)" },
          ].map(r => (
            <div key={r.label} style={{ padding:"12px 14px", borderRadius:16, background:r.bg, border:"1px solid rgba(255,255,255,.7)" }}>
              <div style={{ fontSize:11, fontWeight:600, color:"var(--mute)", textTransform:"uppercase", letterSpacing:".04em" }}>{r.label}</div>
              <div style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:24, color:r.color, marginTop:2 }}>{r.val}</div>
            </div>
          ))}
        </div>

        {/* Target input row */}
        <div style={{ display:"flex", gap:16, alignItems:"center", marginBottom:14, flexWrap:"wrap" }}>
          <label htmlFor="tg" style={{ fontWeight:700, fontSize:14, color:"var(--ink)", whiteSpace:"nowrap" }}>
            Target CGPA
          </label>
          <input
            id="tg" type="range" min={5} max={10} step={0.1} value={target}
            onChange={e => { setTarget(Number(e.target.value)); setInputVal(e.target.value); }}
            aria-label="Target CGPA slider"
            style={{ flex:1, minWidth:120 }}
          />
          <input
            type="number" min={5} max={10} step={0.1}
            value={inputVal}
            onChange={e => handleInput(e.target.value)}
            style={{
              width:72, padding:"6px 10px", borderRadius:12,
              border:"1.5px solid var(--lav)", background:"#fff",
              fontFamily:"var(--font-manrope),sans-serif", fontWeight:800,
              fontSize:16, color:"var(--violet)", textAlign:"center",
              boxShadow:"var(--inset)", outline:"none",
            }}
            aria-label="Target CGPA numeric input"
          />
        </div>

        {/* Result row */}
        <div style={{ display:"flex", gap:30, alignItems:"center", flexWrap:"wrap" }}>
          <RingChart
            progress={Math.min(need / 10, 1)}
            color1={ok ? "#7FAF96" : "#E7A9B8"}
            color2={ok ? "#7B83E8" : "#E3B25C"}
            centerLabel={ok ? fmt(need) : "—"}
            centerSub="avg SGPA"
          />
          <div style={{ flex:1, minWidth:200 }}>
            <div style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:"clamp(44px,7vw,72px)", lineHeight:1, letterSpacing:"-0.04em", color: ok ? "var(--violet)" : "#c0392b" }}>
              {ok && need >= 0 ? fmt(need) : "—"}
            </div>
            <p style={{ color:statusColor, margin:"10px 0 0", fontSize:14, fontWeight:600 }}>
              {statusText}
            </p>
            <div style={{ marginTop:16 }}>
              <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:"var(--mute)", marginBottom:5 }}>
                <span>Progress toward target</span>
                <span style={{ fontWeight:700 }}>{fmt(CURRENT_CGPA)} / {fmt(target, 1)}</span>
              </div>
              <ProgressBar value={Math.min(CURRENT_CGPA / target, 1)} color="var(--peri)" height={10} />
            </div>
          </div>
        </div>
      </Card>

      {/* ── Semester-wise required SGPA breakdown ── */}
      <Card>
        <SectionHeader title="Semester-wise Breakdown" sub="Estimated required SGPA per remaining semester" />
        <div style={{ display:"grid", gap:10 }}>
          {/* Sem 6 (in progress) */}
          <div style={{ display:"flex", alignItems:"center", gap:14, padding:"12px 14px", borderRadius:16, background:"#fbebc8" }}>
            <div style={{ width:40, height:40, borderRadius:12, background:"#fff4dc", display:"grid", placeItems:"center", flexShrink:0 }}>
              <span style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:14, color:"#8a6118" }}>S6</span>
            </div>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:700, fontSize:13, color:"var(--ink)" }}>Semester 6 · {PROJ_CREDITS} credits</div>
              <ProgressBar value={PROJ_SGPA/10} color="#E3B25C" height={6} />
            </div>
            <div style={{ textAlign:"right" }}>
              <div style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:18, color:"#8a6118" }}>{fmt(PROJ_SGPA)}</div>
              <div style={{ fontSize:11, color:"var(--mute)" }}>Projected</div>
            </div>
          </div>

          {/* Remaining semesters */}
          {REM_SEMESTERS.map(rs => {
            const reqForSem = ok ? need : null;
            const color = !reqForSem ? "#aaa" : reqForSem <= 9 ? "var(--peri)" : "#E7A9B8";
            return (
              <div key={rs.sem} style={{ display:"flex", alignItems:"center", gap:14, padding:"12px 14px", borderRadius:16, background:"var(--pearl)" }}>
                <div style={{ width:40, height:40, borderRadius:12, background:"var(--lav)", display:"grid", placeItems:"center", flexShrink:0 }}>
                  <span style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:14, color:"var(--violet)" }}>S{rs.sem}</span>
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700, fontSize:13, color:"var(--ink)" }}>Semester {rs.sem} · {rs.credits} credits</div>
                  <ProgressBar value={reqForSem ? reqForSem/10 : 0} color={color} height={6} />
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:18, color }}>
                    {reqForSem ? fmt(reqForSem) : "—"}
                  </div>
                  <div style={{ fontSize:11, color:"var(--mute)" }}>Required avg</div>
                </div>
              </div>
            );
          })}
        </div>
        <p style={{ fontSize:12, color:"var(--mute)", marginTop:14 }}>
          Remaining semesters are assumed to have equal credit weight. Adjust once official results are available.
        </p>
      </Card>

      {/* ── Target comparison table ── */}
      <Card>
        <SectionHeader title="Compare Target Values" sub="See how different goals change your required SGPA" />
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
            <thead>
              <tr>
                {["Target CGPA","Required avg SGPA","Feasibility","Gap from current"].map(h => (
                  <th key={h} style={{ textAlign:"left", padding:"8px 12px", fontSize:11, fontWeight:700, color:"var(--mute)", textTransform:"uppercase", letterSpacing:".04em", borderBottom:"1px solid var(--lav)" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {compareTargets.map(t => {
                const n = calcNeed(t);
                const feasible = n >= 0 && n <= 10;
                const gap = t - CURRENT_CGPA;
                const isActive = Math.abs(t - target) < 0.05;
                return (
                  <tr key={t} onClick={() => { setTarget(t); setInputVal(String(t)); }}
                    style={{ cursor:"pointer", background: isActive ? "var(--lav)" : "transparent", borderRadius:12 }}>
                    <td style={{ padding:"10px 12px", fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:16, color:"var(--violet)" }}>{fmt(t,1)}</td>
                    <td style={{ padding:"10px 12px", fontWeight:700, color: feasible ? "var(--ink)" : "#c0392b" }}>{feasible ? fmt(n) : "—"}</td>
                    <td style={{ padding:"10px 12px" }}>
                      <span style={{
                        display:"inline-block", padding:"3px 10px", borderRadius:99, fontSize:11, fontWeight:600,
                        background: feasible ? "#dcefe5" : "#fde8e8",
                        color: feasible ? "#3d7a5b" : "#c0392b",
                      }}>
                        {feasible ? (n <= CURRENT_CGPA ? "On track" : "Achievable") : "Not reachable"}
                      </span>
                    </td>
                    <td style={{ padding:"10px 12px", color: gap > 0 ? "#8a6118" : "#3d7a5b", fontWeight:700 }}>
                      {gap > 0 ? `+${fmt(gap)}` : fmt(gap)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p style={{ fontSize:12, color:"var(--mute)", marginTop:12 }}>Click a row to set it as your active target.</p>
      </Card>
    </div>
  );
}
