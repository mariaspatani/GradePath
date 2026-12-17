"use client";

import { useState } from "react";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import ProgressBar from "@/components/ui/ProgressBar";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import { fmt } from "@/lib/demoData";
import type { Scenario } from "@/lib/types";

const DEFAULTS: Scenario[] = [
  { id: "cautious", name: "Cautious", sgpa: 7.5, color: "#E7A9B8" },
  { id: "expected", name: "Expected", sgpa: 8.6, color: "#7B83E8" },
  { id: "stretch", name: "Stretch", sgpa: 9.3, color: "#7FAF96" },
];

function ScenarioCard({
  sc, onChange, resultingCgpa, delta,
}: {
  sc: Scenario;
  onChange: (v: number) => void;
  resultingCgpa: number | null;
  delta: number | null;
}) {
  return (
    <Card topBorderColor={sc.color} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h3 style={{ fontFamily: "var(--font-manrope),sans-serif", fontSize: 18, fontWeight: 800, color: "var(--ink)", margin: 0 }}>{sc.name}</h3>
          <p style={{ margin: "3px 0 0", color: "var(--mute)", fontSize: 13 }}>Next-semester SGPA outcome</p>
        </div>
        {delta != null && (
          <span style={{
            padding: "3px 10px", borderRadius: 99, fontSize: 11, fontWeight: 600,
            background: `${sc.color}22`, color: sc.color, border: `1px solid ${sc.color}66`,
          }}>
            {delta >= 0 ? `+${fmt(delta)} CGPA` : `${fmt(delta)} CGPA`}
          </span>
        )}
      </div>

      <input type="range" min={5} max={10} step={0.1} value={sc.sgpa}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={`${sc.name} SGPA`}
      />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 600, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".04em" }}>Next-sem SGPA</div>
          <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 40, lineHeight: 1, color: "var(--ink)" }}>{fmt(sc.sgpa, 1)}</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".04em" }}>Resulting CGPA</div>
          <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 40, lineHeight: 1, color: sc.color }}>{resultingCgpa != null ? fmt(resultingCgpa) : "—"}</div>
        </div>
      </div>

      {resultingCgpa != null && (
        <div>
          <div style={{ fontSize: 12, color: "var(--mute)", marginBottom: 5 }}>CGPA progress</div>
          <ProgressBar value={resultingCgpa / 10} color={sc.color} height={8} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--mute)", marginTop: 3 }}>
            <span>0</span>
            <span>{fmt(resultingCgpa)} / 10</span>
          </div>
        </div>
      )}

      <span style={{
        display: "inline-block", fontSize: 11, fontWeight: 600,
        padding: "3px 10px", borderRadius: 99,
        background: "#fbebc8", color: "#8a6118", border: "1px dashed #e3b25c",
        alignSelf: "flex-start",
      }}>
        Projected
      </span>
    </Card>
  );
}

export default function Scenarios() {
  const d = useAcademicData();
  const [scenarios, setScenarios] = useState<Scenario[]>(DEFAULTS.map((x) => ({ ...x })));
  const [customName, setCustomName] = useState("");
  const [nextCredits, setNextCredits] = useState<number>(d.projCredits);
  const [nextInput, setNextInput] = useState<string>(String(d.projCredits));

  const calcCGPA = (sgpa: number): number | null => {
    const denom = d.doneCredits + nextCredits;
    if (denom <= 0) return null;
    return (d.donePoints + sgpa * nextCredits) / denom;
  };

  const update = (id: string, sgpa: number) =>
    setScenarios((prev) => prev.map((s) => (s.id === id ? { ...s, sgpa } : s)));

  const addCustom = () => {
    const name = customName.trim() || `Custom ${scenarios.length - 2}`;
    const colors = ["#a78bfa", "#34d399", "#f97316", "#60a5fa"];
    setScenarios((prev) => [...prev, {
      id: `custom-${Date.now()}`,
      name,
      sgpa: 8.0,
      color: colors[(scenarios.length - 3) % colors.length],
    }]);
    setCustomName("");
  };

  const duplicate = (sc: Scenario) =>
    setScenarios((prev) => [...prev, { ...sc, id: `${sc.id}-copy-${Date.now()}`, name: `${sc.name} (copy)` }]);

  const remove = (id: string) =>
    setScenarios((prev) => prev.filter((s) => s.id !== id || DEFAULTS.find((dd) => dd.id === id)));

  const handleNextCredits = (v: string) => {
    setNextInput(v);
    const n = parseFloat(v);
    if (!isNaN(n) && n >= 0) setNextCredits(n);
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Projection assumption */}
      <Card>
        <SectionHeader title="Projection Assumption" sub="Used to estimate how the next-semester SGPA changes your overall CGPA" />
        <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
          <label htmlFor="nextCr" style={{ fontWeight: 700, fontSize: 14, color: "var(--ink)", whiteSpace: "nowrap" }}>
            Credits in next semester
          </label>
          <input
            id="nextCr" type="number" min={0} step={1}
            value={nextInput}
            onChange={(e) => handleNextCredits(e.target.value)}
            style={{
              width: 100, padding: "6px 10px", borderRadius: 12,
              border: "1.5px solid var(--lav)", background: "#fff",
              fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800,
              fontSize: 16, color: "var(--violet)", textAlign: "center",
              boxShadow: "var(--inset)", outline: "none",
            }}
            aria-label="Credits in next semester"
          />
          <span style={{ fontSize: 12, color: "var(--mute)" }}>
            {d.currentCgpa != null
              ? `Current verified CGPA: ${fmt(d.currentCgpa)}`
              : "No verified results yet — resulting CGPA will show once you have results."}
          </span>
        </div>
      </Card>

      {/* Scenario cards */}
      <div className="sc-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 18 }}>
        {scenarios.map((sc) => {
          const cgpa = calcCGPA(sc.sgpa);
          const delta = cgpa != null && d.currentCgpa != null ? cgpa - d.currentCgpa : null;
          return (
            <div key={sc.id} style={{ position: "relative" }}>
              <ScenarioCard sc={sc} onChange={(v) => update(sc.id, v)} resultingCgpa={cgpa} delta={delta} />
              <div style={{ position: "absolute", top: 12, right: 12, display: "flex", gap: 6 }}>
                <button onClick={() => duplicate(sc)} title="Duplicate" style={{ background: "rgba(255,255,255,.8)", border: "1px solid var(--lav)", borderRadius: 8, padding: "4px 8px", fontSize: 11, cursor: "pointer", color: "var(--violet)" }}>
                  ⧉ Dupe
                </button>
                {!DEFAULTS.find((dd) => dd.id === sc.id) && (
                  <button onClick={() => remove(sc.id)} title="Remove" style={{ background: "rgba(255,255,255,.8)", border: "1px solid #E7A9B8", borderRadius: 8, padding: "4px 8px", fontSize: 11, cursor: "pointer", color: "#c0392b" }}>
                    ✕
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add custom scenario */}
      <Card>
        <SectionHeader title="Create Custom Scenario" sub="Add a named scenario to compare" />
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input
            type="text" placeholder="Scenario name (e.g. Conservative)" value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            style={{
              flex: 1, minWidth: 180, padding: "10px 14px", borderRadius: 14,
              border: "1.5px solid var(--lav)", background: "#fff",
              fontSize: 14, color: "var(--ink)", boxShadow: "var(--inset)", outline: "none",
            }}
          />
          <button onClick={addCustom} className="btn" style={{ padding: "10px 20px", fontSize: 14 }}>
            + Add scenario
          </button>
        </div>
      </Card>

      {/* Side-by-side comparison table */}
      <Card>
        <SectionHeader title="Side-by-side Comparison" />
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr>
                {["Scenario", "Next-sem SGPA", "Resulting CGPA", "Change", "Feasibility"].map((h) => (
                  <th key={h} style={{ textAlign: "left", padding: "8px 12px", fontSize: 11, fontWeight: 700, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".04em", borderBottom: "1px solid var(--lav)" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {scenarios.map((sc) => {
                const cgpa = calcCGPA(sc.sgpa);
                const delta = cgpa != null && d.currentCgpa != null ? cgpa - d.currentCgpa : null;
                return (
                  <tr key={sc.id}>
                    <td style={{ padding: "10px 12px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ width: 10, height: 10, borderRadius: 3, background: sc.color, flexShrink: 0 }} />
                        <span style={{ fontWeight: 700, color: "var(--ink)" }}>{sc.name}</span>
                      </div>
                    </td>
                    <td style={{ padding: "10px 12px", fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 16 }}>{fmt(sc.sgpa, 1)}</td>
                    <td style={{ padding: "10px 12px", fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 16, color: sc.color }}>{cgpa != null ? fmt(cgpa) : "—"}</td>
                    <td style={{ padding: "10px 12px", fontWeight: 700, color: delta == null ? "var(--mute)" : delta >= 0 ? "#3d7a5b" : "#c0392b" }}>
                      {delta == null ? "—" : delta >= 0 ? `+${fmt(delta)}` : fmt(delta)}
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      <span style={{
                        display: "inline-block", padding: "3px 10px", borderRadius: 99, fontSize: 11, fontWeight: 600,
                        background: sc.sgpa >= 8.5 ? "#dcefe5" : sc.sgpa >= 7 ? "#fbebc8" : "#fde8e8",
                        color: sc.sgpa >= 8.5 ? "#3d7a5b" : sc.sgpa >= 7 ? "#8a6118" : "#c0392b",
                      }}>
                        {sc.sgpa >= 8.5 ? "Strong" : sc.sgpa >= 7 ? "Moderate" : "Risky"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <p style={{ fontSize: 13, color: "var(--mute)" }}>
        Scenarios are estimates, not guaranteed outcomes.
      </p>

      <style>{`
        @media (max-width: 900px) {
          .sc-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
