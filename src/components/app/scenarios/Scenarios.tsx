"use client";

import { useState } from "react";
import Card from "@/components/ui/Card";
import {
  DONE_CREDITS,
  DONE_POINTS,
  PROJ_CREDITS,
  INITIAL_SCENARIOS,
  fmt,
} from "@/lib/demoData";

const NAMES = ["Cautious", "Expected", "Stretch"];
const COLORS = ["#E7A9B8", "#7B83E8", "#7FAF96"];

export default function Scenarios() {
  const [values, setValues] = useState<number[]>([...INITIAL_SCENARIOS]);

  const update = (i: number, v: number) => {
    setValues((prev) => {
      const next = [...prev];
      next[i] = v;
      return next;
    });
  };

  return (
    <div>
      <div
        className="sc-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3,1fr)",
          gap: 18,
        }}
      >
        {values.map((v, i) => {
          const resultingCGPA =
            (DONE_POINTS + v * PROJ_CREDITS) / (DONE_CREDITS + PROJ_CREDITS);

          return (
            <Card key={NAMES[i]} topBorderColor={COLORS[i]}>
              <h3
                style={{
                  fontFamily: "var(--font-manrope), sans-serif",
                  fontSize: 18,
                  color: "var(--ink)",
                }}
              >
                {NAMES[i]}
              </h3>
              <p
                style={{
                  margin: "2px 0 14px",
                  color: "var(--mute)",
                  fontSize: 14,
                }}
              >
                Sem 6 SGPA outcome
              </p>

              <input
                type="range"
                min={5}
                max={10}
                step={0.1}
                value={v}
                onChange={(e) => update(i, Number(e.target.value))}
                aria-label={`${NAMES[i]} SGPA`}
              />

              {/* SGPA value */}
              <div
                style={{
                  fontFamily: "var(--font-manrope), sans-serif",
                  fontWeight: 800,
                  fontSize: 46,
                  marginTop: 14,
                  color: "var(--ink)",
                }}
              >
                {fmt(v, 1)}
              </div>

              <small style={{ color: "var(--mute)" }}>Resulting CGPA</small>

              {/* Resulting CGPA large number */}
              <div
                style={{
                  fontFamily: "var(--font-manrope), sans-serif",
                  fontWeight: 800,
                  fontSize: 44,
                  lineHeight: 1,
                  letterSpacing: "-0.04em",
                  color: "var(--violet)",
                }}
              >
                {fmt(resultingCGPA)}
              </div>

              <span
                style={{
                  display: "inline-block",
                  fontSize: 12,
                  fontWeight: 600,
                  padding: "3px 10px",
                  borderRadius: 99,
                  marginTop: 6,
                  background: "#fbebc8",
                  color: "#8a6118",
                  border: "1px dashed #e3b25c",
                }}
              >
                Projected
              </span>
            </Card>
          );
        })}
      </div>

      <p style={{ fontSize: 13, color: "var(--mute)", marginTop: 14 }}>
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
