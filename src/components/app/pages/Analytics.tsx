"use client";

import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import DemoBadge from "@/components/ui/DemoBadge";
import DonutChart from "@/components/ui/DonutChart";
import ProgressBar from "@/components/ui/ProgressBar";
import {
  SEMESTERS, SUBJECT_RECORDS, GRADE_COLORS,
  CURRENT_CGPA, DEFAULT_TARGET, DONE_CREDITS, DONE_POINTS,
  PROJ_SGPA, PROJ_CREDITS, fmt,
} from "@/lib/demoData";

export default function Analytics() {
  // ── SGPA trend data ──────────────────────────────────────────────
  const semSGPAs = SEMESTERS.map(s=>s.sgpa);
  const maxSGPA = Math.max(...semSGPAs, PROJ_SGPA);
  const minSGPA = Math.min(...semSGPAs) - 0.5;

  const W=560, H=200;
  const pts = [...SEMESTERS.map(s=>s.sgpa), PROJ_SGPA];
  const xFn = (i:number) => 40 + i*(W-60)/(pts.length-1);
  const yFn = (v:number) => H-30 - ((v-minSGPA)/(maxSGPA-minSGPA+0.3))*(H-50);
  const linePath = pts.map((v,i)=>`${i?"L":"M"}${xFn(i)},${yFn(v)}`).join("");
  const areaPath = `${linePath}L${xFn(pts.length-1)},${H-30}L${xFn(0)},${H-30}Z`;

  // ── CGPA progression ─────────────────────────────────────────────
  const cgpaPts: number[] = [];
  let cumP=0, cumC=0;
  SEMESTERS.forEach(s=>{ cumP+=s.sgpa*s.credits; cumC+=s.credits; cgpaPts.push(cumP/cumC); });
  cgpaPts.push((DONE_POINTS+PROJ_SGPA*PROJ_CREDITS)/(DONE_CREDITS+PROJ_CREDITS));

  const cyFn = (v:number) => H-30 - ((v-7)/(10-7))*(H-50);
  const cLinePath = cgpaPts.map((v,i)=>`${i?"L":"M"}${xFn(i)},${cyFn(v)}`).join("");
  const cAreaPath = `${cLinePath}L${xFn(cgpaPts.length-1)},${H-30}L${xFn(0)},${H-30}Z`;

  // ── Grade distribution ────────────────────────────────────────────
  const gradeCount: Record<string,number> = {};
  SUBJECT_RECORDS.forEach(s=>{ gradeCount[s.grade]=(gradeCount[s.grade]??0)+1; });
  const totalSubj = SUBJECT_RECORDS.length;
  const ORDER = ["S","A+","A","B+","B","C","D","F"];
  const slices = ORDER.filter(g=>gradeCount[g]).map(g=>({label:g, value:gradeCount[g], color:GRADE_COLORS[g]??"#aaa"}));

  // ── Subject performance ranking ───────────────────────────────────
  const byGP = [...SUBJECT_RECORDS].sort((a,b)=>b.gradePoint-a.gradePoint);

  // ── Improvement indicators ────────────────────────────────────────
  const semDeltas = SEMESTERS.slice(1).map((s,i)=>({ sem:s.sem, delta:s.sgpa-SEMESTERS[i].sgpa }));

  return (
    <div style={{ display:"grid", gap:18 }}>
      {/* ── SGPA trend ── */}
      <Card>
        <SectionHeader title="SGPA Trend" action={<DemoBadge />} />
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="SGPA trend chart">
          <defs>
            <linearGradient id="sgpa-fill" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#7B83E8" stopOpacity="0.35"/>
              <stop offset="1" stopColor="#7B83E8" stopOpacity="0"/>
            </linearGradient>
          </defs>
          {[7.5,8,8.5,9].filter(v=>v>minSGPA).map(v=>(
            <g key={v}>
              <line x1="40" x2={W-20} y1={yFn(v)} y2={yFn(v)} stroke="#e6e0f5"/>
              <text x="4" y={yFn(v)+4} fontSize="11" fill="#6E6585">{v}</text>
            </g>
          ))}
          <path d={areaPath} fill="url(#sgpa-fill)"/>
          <path d={linePath} fill="none" stroke="#E7A9B8" strokeWidth="8" opacity=".4" transform="translate(0,6)" strokeLinecap="round"/>
          <path d={linePath} fill="none" stroke="#5B4B9A" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
          {pts.map((v,i)=>{
            const isProj = i===pts.length-1;
            return (
              <g key={i}>
                <circle cx={xFn(i)} cy={yFn(v)} r="6" fill={isProj?"#fff4dc":"#fff"} stroke={isProj?"#E3B25C":"#5B4B9A"} strokeWidth="2.5" strokeDasharray={isProj?"3 3":undefined}/>
                <text x={xFn(i)} y={H-8} fontSize="11" textAnchor="middle" fill="#6E6585">S{i+1}</text>
                <text x={xFn(i)} y={yFn(v)-10} fontSize="10" textAnchor="middle" fill={isProj?"#8a6118":"var(--violet)"} fontWeight="700">{fmt(v)}</text>
              </g>
            );
          })}
        </svg>
      </Card>

      {/* ── CGPA progression ── */}
      <Card>
        <SectionHeader title="CGPA Progression" action={<DemoBadge />} />
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="CGPA progression chart">
          <defs>
            <linearGradient id="cgpa-fill2" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#7FAF96" stopOpacity="0.35"/>
              <stop offset="1" stopColor="#7FAF96" stopOpacity="0"/>
            </linearGradient>
          </defs>
          {[7.5,8,8.5,9].map(v=>(
            <g key={v}>
              <line x1="40" x2={W-20} y1={cyFn(v)} y2={cyFn(v)} stroke="#e6e0f5"/>
              <text x="4" y={cyFn(v)+4} fontSize="11" fill="#6E6585">{v}</text>
            </g>
          ))}
          <path d={cAreaPath} fill="url(#cgpa-fill2)"/>
          <path d={cLinePath} fill="none" stroke="#E7A9B8" strokeWidth="7" opacity=".4" transform="translate(0,6)" strokeLinecap="round"/>
          <path d={cLinePath} fill="none" stroke="#7FAF96" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
          {cgpaPts.map((v,i)=>{
            const isProj = i===cgpaPts.length-1;
            return (
              <g key={i}>
                <circle cx={xFn(i)} cy={cyFn(v)} r="6" fill={isProj?"#fff4dc":"#fff"} stroke={isProj?"#E3B25C":"#7FAF96"} strokeWidth="2.5" strokeDasharray={isProj?"3 3":undefined}/>
                <text x={xFn(i)} y={H-8} fontSize="11" textAnchor="middle" fill="#6E6585">S{i+1}</text>
              </g>
            );
          })}
          {/* Target line */}
          <line x1="40" x2={W-20} y1={cyFn(DEFAULT_TARGET)} y2={cyFn(DEFAULT_TARGET)} stroke="#E3B25C" strokeWidth="1.5" strokeDasharray="6 4"/>
          <text x={W-18} y={cyFn(DEFAULT_TARGET)-5} fontSize="10" fill="#8a6118" textAnchor="end">Target {DEFAULT_TARGET}</text>
        </svg>
      </Card>

      {/* ── Grade distribution + Subject ranking ── */}
      <div className="grid2a" style={{ display:"grid", gridTemplateColumns:"1fr 1.4fr", gap:18 }}>
        <Card>
          <SectionHeader title="Grade Distribution" action={<DemoBadge />} />
          <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:16 }}>
            <DonutChart slices={slices} size={160} thickness={22} centerLabel={`${totalSubj}`} centerSub="subjects"/>
            <div style={{ width:"100%", display:"grid", gap:7 }}>
              {slices.map(sl=>(
                <div key={sl.label} style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <div style={{ width:10, height:10, borderRadius:3, background:sl.color, flexShrink:0 }}/>
                  <span style={{ flex:1, fontSize:12, fontWeight:600, color:"var(--ink)" }}>Grade {sl.label}</span>
                  <span style={{ fontSize:12, color:"var(--mute)" }}>{sl.value} ({Math.round(sl.value/totalSubj*100)}%)</span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <SectionHeader title="Subject Performance Ranking" action={<DemoBadge />} />
          <div style={{ display:"grid", gap:8 }}>
            {byGP.slice(0,8).map(s=>(
              <div key={s.code} style={{ display:"flex", gap:10, alignItems:"center" }}>
                <div style={{ width:30, height:30, borderRadius:8, background:`${GRADE_COLORS[s.grade]}22`, display:"grid", placeItems:"center", flexShrink:0, border:`1px solid ${GRADE_COLORS[s.grade]}55` }}>
                  <span style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:11, color:GRADE_COLORS[s.grade] }}>{s.grade}</span>
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:12, fontWeight:600, color:"var(--ink)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{s.name}</div>
                  <ProgressBar value={s.gradePoint/10} color={GRADE_COLORS[s.grade]} height={4}/>
                </div>
                <span style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:14, color:GRADE_COLORS[s.grade], flexShrink:0 }}>{s.gradePoint}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ── Improvement indicators ── */}
      <Card>
        <SectionHeader title="Academic Improvement Indicators" action={<DemoBadge />} />
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))", gap:12 }}>
          {semDeltas.map(d=>(
            <div key={d.sem} style={{
              padding:"14px 16px", borderRadius:16,
              background: d.delta > 0 ? "#dcefe5" : d.delta === 0 ? "var(--pearl)" : "#fde8e8",
              border:"1px solid rgba(255,255,255,.7)",
            }}>
              <div style={{ fontSize:11, fontWeight:600, color:"var(--mute)", textTransform:"uppercase", letterSpacing:".04em" }}>S{d.sem-1}→S{d.sem}</div>
              <div style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:24, color: d.delta>0?"#3d7a5b":d.delta===0?"var(--ink)":"#c0392b", marginTop:4 }}>
                {d.delta > 0 ? "+" : ""}{fmt(d.delta)}
              </div>
              <div style={{ fontSize:11, color: d.delta>0?"#3d7a5b":d.delta===0?"var(--mute)":"#c0392b", marginTop:2 }}>
                {d.delta > 0 ? "Improved" : d.delta === 0 ? "No change" : "Dipped"}
              </div>
            </div>
          ))}
          <div style={{ padding:"14px 16px", borderRadius:16, background:"var(--lav)", border:"1px solid rgba(255,255,255,.7)" }}>
            <div style={{ fontSize:11, fontWeight:600, color:"var(--mute)", textTransform:"uppercase", letterSpacing:".04em" }}>Overall CGPA</div>
            <div style={{ fontFamily:"var(--font-manrope),sans-serif", fontWeight:800, fontSize:24, color:"var(--violet)", marginTop:4 }}>{fmt(CURRENT_CGPA)}</div>
            <div style={{ fontSize:11, color:"var(--violet)", marginTop:2 }}>Verified</div>
          </div>
        </div>
      </Card>

      <style>{`
        @media (max-width:900px) { .grid2a { grid-template-columns:1fr !important; } }
      `}</style>
    </div>
  );
}
