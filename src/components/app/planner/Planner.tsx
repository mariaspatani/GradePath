"use client";

import { useState } from "react";
import Card from "@/components/ui/Card";
import RingChart from "@/components/ui/RingChart";
import {
  DONE_CREDITS,
  DONE_POINTS,
  PROJ_SGPA,
  PROJ_CREDITS,
  REM_CREDITS,
  DEFAULT_TARGET,
  fmt,
} from "@/lib/demoData";

export default function Planner() {
  const [target, setTarget] = useState(DEFAULT_TARGET);

  const totalRemaining = REM_CREDITS + PROJ_CREDITS;
  const need =
    (target * (DONE_CREDITS + totalRemaining) - DONE_POINTS) / totalRemaining;
  const ok = need <= 10;

  // already-on-track check: compare need vs current pace
  const currentPace =
    (DONE_POINTS + PROJ_SGPA * PROJ_CREDITS) / (DONE_CREDITS + PROJ_CREDITS);
  const onTrack = need <= currentPace;

  let statusText = "Average SGPA needed over your remaining semesters.";
  if (!ok) {
    statusText = "This target is not reachable with the remaining credits.";
  } else if (onTrack) {
    statusText = "Your current pace already meets this target.";
  }

  return (
    <Card>
      <h3
        style={{
          fontFamily: "var(--font-manrope), sans-serif",
          fontSize: 18,
          marginBottom: 14,
          color: "var(--ink)",
        }}
      >
        Target CGPA planner
      </h3>
      <p style={{ margin: "0 0 18px", color: "var(--mute)" }}>
        Move the slider to set a target. The result uses {DONE_CREDITS} completed
        and {totalRemaining} remaining credits.
      </p>

      <label htmlFor="tg" style={{ fontWeight: 600, color: "var(--ink)" }}>
        Target CGPA: {fmt(target, 1)}
      </label>
      <input
        id="tg"
        type="range"
        min={7}
        max={10}
        step={0.1}
        value={target}
        onChange={(e) => setTarget(Number(e.target.value))}
        aria-label="Target CGPA"
        style={{ marginTop: 10 }}
      />

      <div
        style={{
          display: "flex",
          gap: 30,
          alignItems: "center",
          flexWrap: "wrap",
          marginTop: 28,
        }}
      >
        <RingChart
          progress={Math.min(need / 10, 1)}
          color1={ok ? "#7FAF96" : "#E7A9B8"}
          color2={ok ? "#7B83E8" : "#E3B25C"}
          centerLabel={fmt(need)}
          centerSub="avg SGPA"
        />

        <div style={{ flex: 1, minWidth: 220 }}>
          <div
            style={{
              fontFamily: "var(--font-manrope), sans-serif",
              fontWeight: 800,
              fontSize: "clamp(52px,9vw,88px)",
              lineHeight: 1,
              letterSpacing: "-0.04em",
              color: "var(--violet)",
            }}
          >
            {fmt(need)}
          </div>
          <p style={{ color: "var(--mute)", margin: "8px 0 0" }}>
            {statusText}
          </p>
        </div>
      </div>

      <p style={{ fontSize: 13, color: "var(--mute)", marginTop: 14 }}>
        Estimate only: credit-weighted average (demo). Final rules will follow
        your KTU regulation.
      </p>
    </Card>
  );
}
