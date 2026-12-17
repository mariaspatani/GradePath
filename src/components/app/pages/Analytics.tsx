"use client";

import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import DemoBadge from "@/components/ui/DemoBadge";
import DonutChart from "@/components/ui/DonutChart";
import ProgressBar from "@/components/ui/ProgressBar";
import EmptyState from "@/components/ui/EmptyState";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import { useAppMode } from "@/lib/context/AppModeContext";
import { GRADE_COLORS, fmt } from "@/lib/demoData";

const W = 560;
const H = 200;
const ORDER = ["S", "A+", "A", "B+", "B", "C", "D", "F"];

export default function Analytics() {
  const d = useAcademicData();
  const { mode } = useAppMode();
  const badge = mode === "demo" ? <DemoBadge /> : undefined;

  // ── SGPA trend (verified semesters + optional projection) ──────────
  const sgpaPts = [
    ...d.semesters.map((s) => s.sgpa),
    ...(d.projSgpa != null ? [d.projSgpa] : []),
  ];
  const minSGPA = sgpaPts.length > 0 ? Math.min(...sgpaPts) - 0.5 : 7;
  const maxSGPA = sgpaPts.length > 0 ? Math.max(...sgpaPts) : 10;
  const xFn = (i: number, count: number) => 40 + (count > 1 ? i * (W - 60) / (count - 1) : 0);
  const yFn = (v: number) => H - 30 - ((v - minSGPA) / (maxSGPA - minSGPA + 0.3)) * (H - 50);
  const sgpaLine = sgpaPts.map((v, i) => `${i ? "L" : "M"}${xFn(i, sgpaPts.length)},${yFn(v)}`).join("");
  const sgpaArea = `${sgpaLine}L${xFn(sgpaPts.length - 1, sgpaPts.length)},${H - 30}L${xFn(0, sgpaPts.length)},${H - 30}Z`;

  // ── CGPA progression ──────────────────────────────────────────────
  const cgpaPts: number[] = [];
  let cumP = 0, cumC = 0;
  d.semesters.forEach((s) => { cumP += s.sgpa * s.credits; cumC += s.credits; if (cumC > 0) cgpaPts.push(cumP / cumC); });
  if (d.projSgpa != null && d.projCredits > 0 && d.doneCredits + d.projCredits > 0) {
    cgpaPts.push((d.donePoints + d.projSgpa * d.projCredits) / (d.doneCredits + d.projCredits));
  }
  const cyFn = (v: number) => H - 30 - ((v - 7) / (10 - 7)) * (H - 50);
  const cLinePath = cgpaPts.map((v, i) => `${i ? "L" : "M"}${xFn(i, cgpaPts.length)},${cyFn(v)}`).join("");
  const cAreaPath = `${cLinePath}L${xFn(cgpaPts.length - 1, cgpaPts.length)},${H - 30}L${xFn(0, cgpaPts.length)},${H - 30}Z`;

  // ── Grade distribution ────────────────────────────────────────────
  const gradeCount: Record<string, number> = {};
  d.subjectRecords.forEach((s) => { gradeCount[s.grade] = (gradeCount[s.grade] ?? 0) + 1; });
  const totalSubj = d.subjectRecords.length;
  const slices = ORDER.filter((g) => gradeCount[g]).map((g) => ({ label: g, value: gradeCount[g], color: GRADE_COLORS[g] ?? "#aaa" }));

  // ── Subject performance ranking ───────────────────────────────────
  const byGP = [...d.subjectRecords].sort((a, b) => b.gradePoint - a.gradePoint);

  // ── Improvement indicators ────────────────────────────────────────
  const semDeltas = d.semesters.slice(1).map((s, i) => ({ sem: s.sem, delta: s.sgpa - d.semesters[i].sgpa }));

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* ── SGPA trend ── */}
      <Card>
        <SectionHeader title="SGPA Trend" action={badge} />
        {sgpaPts.length < 2 ? (
          <EmptyState compact title="No SGPA trend yet" message="Add at least two semesters of results to plot your SGPA trend." />
        ) : (
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="SGPA trend chart">
            <defs>
              <linearGradient id="sgpa-fill" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#7B83E8" stopOpacity="0.35" />
                <stop offset="1" stopColor="#7B83E8" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[7.5, 8, 8.5, 9].filter((v) => v > minSGPA).map((v) => (
              <g key={v}>
                <line x1="40" x2={W - 20} y1={yFn(v)} y2={yFn(v)} stroke="#e6e0f5" />
                <text x="4" y={yFn(v) + 4} fontSize="11" fill="#6E6585">{v}</text>
              </g>
            ))}
            <path d={sgpaArea} fill="url(#sgpa-fill)" />
            <path d={sgpaLine} fill="none" stroke="#E7A9B8" strokeWidth="8" opacity=".4" transform="translate(0,6)" strokeLinecap="round" />
            <path d={sgpaLine} fill="none" stroke="#5B4B9A" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            {sgpaPts.map((v, i) => {
              const isProj = d.projSgpa != null && i === sgpaPts.length - 1;
              return (
                <g key={i}>
                  <circle cx={xFn(i, sgpaPts.length)} cy={yFn(v)} r="6" fill={isProj ? "#fff4dc" : "#fff"} stroke={isProj ? "#E3B25C" : "#5B4B9A"} strokeWidth="2.5" strokeDasharray={isProj ? "3 3" : undefined} />
                  <text x={xFn(i, sgpaPts.length)} y={H - 8} fontSize="11" textAnchor="middle" fill="#6E6585">S{i + 1}</text>
                  <text x={xFn(i, sgpaPts.length)} y={yFn(v) - 10} fontSize="10" textAnchor="middle" fill={isProj ? "#8a6118" : "var(--violet)"} fontWeight="700">{fmt(v)}</text>
                </g>
              );
            })}
          </svg>
        )}
      </Card>

      {/* ── CGPA progression ── */}
      <Card>
        <SectionHeader title="CGPA Progression" action={badge} />
        {cgpaPts.length < 2 ? (
          <EmptyState compact title="Not enough results to plot" message="Add at least two semesters of results to see your CGPA progression." />
        ) : (
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="CGPA progression chart">
            <defs>
              <linearGradient id="cgpa-fill2" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#7FAF96" stopOpacity="0.35" />
                <stop offset="1" stopColor="#7FAF96" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[7.5, 8, 8.5, 9].map((v) => (
              <g key={v}>
                <line x1="40" x2={W - 20} y1={cyFn(v)} y2={cyFn(v)} stroke="#e6e0f5" />
                <text x="4" y={cyFn(v) + 4} fontSize="11" fill="#6E6585">{v}</text>
              </g>
            ))}
            <path d={cAreaPath} fill="url(#cgpa-fill2)" />
            <path d={cLinePath} fill="none" stroke="#E7A9B8" strokeWidth="7" opacity=".4" transform="translate(0,6)" strokeLinecap="round" />
            <path d={cLinePath} fill="none" stroke="#7FAF96" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            {cgpaPts.map((v, i) => {
              const isProj = d.projSgpa != null && i === cgpaPts.length - 1;
              return (
                <g key={i}>
                  <circle cx={xFn(i, cgpaPts.length)} cy={cyFn(v)} r="6" fill={isProj ? "#fff4dc" : "#fff"} stroke={isProj ? "#E3B25C" : "#7FAF96"} strokeWidth="2.5" strokeDasharray={isProj ? "3 3" : undefined} />
                  <text x={xFn(i, cgpaPts.length)} y={H - 8} fontSize="11" textAnchor="middle" fill="#6E6585">S{i + 1}</text>
                </g>
              );
            })}
            {d.targetCgpa != null && (
              <>
                <line x1="40" x2={W - 20} y1={cyFn(d.targetCgpa)} y2={cyFn(d.targetCgpa)} stroke="#E3B25C" strokeWidth="1.5" strokeDasharray="6 4" />
                <text x={W - 18} y={cyFn(d.targetCgpa) - 5} fontSize="10" fill="#8a6118" textAnchor="end">Target {d.targetCgpa}</text>
              </>
            )}
          </svg>
        )}
      </Card>

      {/* ── Grade distribution + Subject ranking ── */}
      <div className="grid2a" style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: 18 }}>
        <Card>
          <SectionHeader title="Grade Distribution" action={badge} />
          {totalSubj === 0 ? (
            <EmptyState compact title="No grades yet" message="Grade distribution appears once your results are added." />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
              <DonutChart slices={slices} size={160} thickness={22} centerLabel={`${totalSubj}`} centerSub="subjects" />
              <div style={{ width: "100%", display: "grid", gap: 7 }}>
                {slices.map((sl) => (
                  <div key={sl.label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 3, background: sl.color, flexShrink: 0 }} />
                    <span style={{ flex: 1, fontSize: 12, fontWeight: 600, color: "var(--ink)" }}>Grade {sl.label}</span>
                    <span style={{ fontSize: 12, color: "var(--mute)" }}>{sl.value} ({Math.round(sl.value / totalSubj * 100)}%)</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card>
          <SectionHeader title="Subject Performance Ranking" action={badge} />
          {byGP.length === 0 ? (
            <EmptyState compact title="No subject results yet" message="Your subject ranking appears once your results are added." />
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {byGP.slice(0, 8).map((s) => (
                <div key={s.code} style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <div style={{ width: 30, height: 30, borderRadius: 8, background: `${GRADE_COLORS[s.grade] ?? "#aaa"}22`, display: "grid", placeItems: "center", flexShrink: 0, border: `1px solid ${GRADE_COLORS[s.grade] ?? "#aaa"}55` }}>
                    <span style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 11, color: GRADE_COLORS[s.grade] ?? "#aaa" }}>{s.grade}</span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.name}</div>
                    <ProgressBar value={s.gradePoint / 10} color={GRADE_COLORS[s.grade] ?? "#aaa"} height={4} />
                  </div>
                  <span style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 14, color: GRADE_COLORS[s.grade] ?? "#aaa", flexShrink: 0 }}>{s.gradePoint}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* ── Improvement indicators ── */}
      <Card>
        <SectionHeader title="Academic Improvement Indicators" action={badge} />
        {d.semesters.length === 0 ? (
          <EmptyState compact title="No improvement data yet" message="Semester-over-semester improvement appears once your results are added." />
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 12 }}>
            {semDeltas.map((delta) => (
              <div key={delta.sem} style={{
                padding: "14px 16px", borderRadius: 16,
                background: delta.delta > 0 ? "#dcefe5" : delta.delta === 0 ? "var(--pearl)" : "#fde8e8",
                border: "1px solid rgba(255,255,255,.7)",
              }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".04em" }}>S{delta.sem - 1}→S{delta.sem}</div>
                <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 24, color: delta.delta > 0 ? "#3d7a5b" : delta.delta === 0 ? "var(--ink)" : "#c0392b", marginTop: 4 }}>
                  {delta.delta > 0 ? "+" : ""}{fmt(delta.delta)}
                </div>
                <div style={{ fontSize: 11, color: delta.delta > 0 ? "#3d7a5b" : delta.delta === 0 ? "var(--mute)" : "#c0392b", marginTop: 2 }}>
                  {delta.delta > 0 ? "Improved" : delta.delta === 0 ? "No change" : "Dipped"}
                </div>
              </div>
            ))}
            <div style={{ padding: "14px 16px", borderRadius: 16, background: "var(--lav)", border: "1px solid rgba(255,255,255,.7)" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".04em" }}>Overall CGPA</div>
              <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 24, color: "var(--violet)", marginTop: 4 }}>{d.currentCgpa != null ? fmt(d.currentCgpa) : "—"}</div>
              <div style={{ fontSize: 11, color: "var(--violet)", marginTop: 2 }}>Verified</div>
            </div>
          </div>
        )}
      </Card>

      <style>{`
        @media (max-width:900px) { .grid2a { grid-template-columns:1fr !important; } }
      `}</style>
    </div>
  );
}
