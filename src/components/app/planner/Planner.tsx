"use client";

import { useState } from "react";
import Card from "@/components/ui/Card";
import RingChart from "@/components/ui/RingChart";
import ProgressBar from "@/components/ui/ProgressBar";
import SectionHeader from "@/components/ui/SectionHeader";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import { fmt } from "@/lib/demoData";

const NA = "Not available";

export default function Planner() {
  const d = useAcademicData();

  const doneCredits = d.doneCredits;
  const donePoints = d.donePoints;
  const defaultRem = d.remCredits + d.projCredits;
  const defaultTarget = d.targetCgpa ?? 8.5;

  const [remCredits, setRemCredits] = useState<number>(defaultRem);
  const [remInput, setRemInput] = useState<string>(String(defaultRem));
  const [target, setTarget] = useState<number>(defaultTarget);
  const [inputVal, setInputVal] = useState<string>(String(defaultTarget));
  const compareTargets = [7.5, 8.0, 8.5, 9.0];

  const need = remCredits > 0 ? (target * (doneCredits + remCredits) - donePoints) / remCredits : null;
  const ok = need != null && need >= 0 && need <= 10;
  const currentPace = d.currentCgpa;
  const onTrack = ok && need != null && currentPace != null && need <= currentPace;

  let statusText = "Enter your remaining credits to calculate the average SGPA you need.";
  let statusColor = "var(--mute)";
  if (need != null) {
    if (need < 0) { statusText = "This target is already secured by your completed semesters."; statusColor = "#3d7a5b"; }
    else if (!ok) { statusText = "This target is not reachable."; statusColor = "#c0392b"; }
    else if (onTrack) { statusText = "Your current pace already meets this target!"; statusColor = "#3d7a5b"; }
    else { statusText = "Average SGPA required over your remaining credits."; statusColor = "var(--mute)"; }
  }

  const handleRem = (v: string) => {
    setRemInput(v);
    const n = parseFloat(v);
    if (!isNaN(n) && n >= 0) setRemCredits(n);
  };
  const handleTarget = (v: string) => {
    setInputVal(v);
    const n = parseFloat(v);
    if (!isNaN(n) && n >= 0 && n <= 10) setTarget(n);
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* ── Main planner card ── */}
      <Card>
        <SectionHeader
          title="CGPA Target Planner"
          sub="Estimate only · credit-weighted average · KTU rules will apply"
        />

        {/* Stats row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, marginBottom: 24 }}>
          {[
            { label: "Current CGPA", val: currentPace != null ? fmt(currentPace) : NA, color: "var(--violet)", bg: "var(--lav)" },
            { label: "Completed credits", val: `${doneCredits}`, color: "var(--ink)", bg: "var(--pearl)" },
            { label: "Remaining credits", val: remCredits > 0 ? `${remCredits}` : NA, color: "var(--ink)", bg: "var(--pearl)" },
          ].map((r) => (
            <div key={r.label} style={{ padding: "12px 14px", borderRadius: 16, background: r.bg, border: "1px solid rgba(255,255,255,.7)" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".04em" }}>{r.label}</div>
              <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: r.val === NA ? 16 : 24, color: r.color, marginTop: 2 }}>{r.val}</div>
            </div>
          ))}
        </div>

        {/* Target CGPA input row */}
        <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 14, flexWrap: "wrap" }}>
          <label htmlFor="tg" style={{ fontWeight: 700, fontSize: 14, color: "var(--ink)", whiteSpace: "nowrap" }}>
            Target CGPA
          </label>
          <input
            id="tg" type="range" min={5} max={10} step={0.1} value={target}
            onChange={(e) => { setTarget(Number(e.target.value)); setInputVal(e.target.value); }}
            aria-label="Target CGPA slider"
            style={{ flex: 1, minWidth: 120 }}
          />
          <input
            type="number" min={5} max={10} step={0.1}
            value={inputVal}
            onChange={(e) => handleTarget(e.target.value)}
            style={{
              width: 72, padding: "6px 10px", borderRadius: 12,
              border: "1.5px solid var(--lav)", background: "#fff",
              fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800,
              fontSize: 16, color: "var(--violet)", textAlign: "center",
              boxShadow: "var(--inset)", outline: "none",
            }}
            aria-label="Target CGPA numeric input"
          />
        </div>

        {/* Remaining credits input row */}
        <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 24, flexWrap: "wrap" }}>
          <label htmlFor="rem" style={{ fontWeight: 700, fontSize: 14, color: "var(--ink)", whiteSpace: "nowrap" }}>
            Remaining credits
          </label>
          <input
            id="rem" type="number" min={0} step={1}
            value={remInput}
            onChange={(e) => handleRem(e.target.value)}
            style={{
              width: 100, padding: "6px 10px", borderRadius: 12,
              border: "1.5px solid var(--lav)", background: "#fff",
              fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800,
              fontSize: 16, color: "var(--violet)", textAlign: "center",
              boxShadow: "var(--inset)", outline: "none",
            }}
            aria-label="Remaining credits input"
          />
          <span style={{ fontSize: 12, color: "var(--mute)" }}>
            Credits you still need to complete in future semesters.
          </span>
        </div>

        {/* Result row */}
        <div style={{ display: "flex", gap: 30, alignItems: "center", flexWrap: "wrap" }}>
          <RingChart
            progress={need != null ? Math.min(Math.max(need, 0) / 10, 1) : 0}
            color1={ok ? "#7FAF96" : "#E7A9B8"}
            color2={ok ? "#7B83E8" : "#E3B25C"}
            centerLabel={ok && need != null ? fmt(need) : "—"}
            centerSub="avg SGPA"
          />
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: "clamp(44px,7vw,72px)", lineHeight: 1, letterSpacing: "-0.04em", color: ok ? "var(--violet)" : "#c0392b" }}>
              {ok && need != null ? fmt(need) : "—"}
            </div>
            <p style={{ color: statusColor, margin: "10px 0 0", fontSize: 14, fontWeight: 600 }}>
              {statusText}
            </p>
            {currentPace != null && target > 0 && (
              <div style={{ marginTop: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--mute)", marginBottom: 5 }}>
                  <span>Progress toward target</span>
                  <span style={{ fontWeight: 700 }}>{fmt(currentPace)} / {fmt(target, 1)}</span>
                </div>
                <ProgressBar value={Math.min(currentPace / target, 1)} color="var(--peri)" height={10} />
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* ── Target comparison table ── */}
      <Card>
        <SectionHeader title="Compare Target Values" sub="See how different goals change your required SGPA" />
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr>
                {["Target CGPA", "Required avg SGPA", "Feasibility", "Gap from current"].map((h) => (
                  <th key={h} style={{ textAlign: "left", padding: "8px 12px", fontSize: 11, fontWeight: 700, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".04em", borderBottom: "1px solid var(--lav)" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {compareTargets.map((t) => {
                const n = remCredits > 0 ? (t * (doneCredits + remCredits) - donePoints) / remCredits : null;
                const feasible = n != null && n >= 0 && n <= 10;
                const gap = currentPace != null ? t - currentPace : null;
                const isActive = Math.abs(t - target) < 0.05;
                return (
                  <tr key={t} onClick={() => { setTarget(t); setInputVal(String(t)); }}
                    style={{ cursor: "pointer", background: isActive ? "var(--lav)" : "transparent", borderRadius: 12 }}>
                    <td style={{ padding: "10px 12px", fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 16, color: "var(--violet)" }}>{fmt(t, 1)}</td>
                    <td style={{ padding: "10px 12px", fontWeight: 700, color: feasible ? "var(--ink)" : "#c0392b" }}>{n != null && feasible ? fmt(n) : "—"}</td>
                    <td style={{ padding: "10px 12px" }}>
                      <span style={{
                        display: "inline-block", padding: "3px 10px", borderRadius: 99, fontSize: 11, fontWeight: 600,
                        background: feasible ? "#dcefe5" : "#fde8e8",
                        color: feasible ? "#3d7a5b" : "#c0392b",
                      }}>
                        {n == null ? "Set credits" : feasible ? (currentPace != null && n <= currentPace ? "On track" : "Achievable") : "Not reachable"}
                      </span>
                    </td>
                    <td style={{ padding: "10px 12px", color: gap == null ? "var(--mute)" : gap > 0 ? "#8a6118" : "#3d7a5b", fontWeight: 700 }}>
                      {gap == null ? "—" : gap > 0 ? `+${fmt(gap)}` : fmt(gap)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: 12, color: "var(--mute)", marginTop: 12 }}>Click a row to set it as your active target.</p>
      </Card>
    </div>
  );
}
