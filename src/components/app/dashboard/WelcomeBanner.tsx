"use client";

import RingChart from "@/components/ui/RingChart";
import { CURRENT_CGPA, DEFAULT_TARGET, DONE_CREDITS, fmt } from "@/lib/demoData";

export default function WelcomeBanner() {
  const progress = CURRENT_CGPA / DEFAULT_TARGET;

  return (
    <section
      style={{
        borderRadius: 32,
        padding: 32,
        position: "relative",
        overflow: "hidden",
        background: "linear-gradient(120deg,#cdd1ff,#ece3f7 55%,#f9dfe3)",
        boxShadow: "var(--raise)",
        border: "1px solid #fff",
        display: "flex",
        justifyContent: "space-between",
        gap: 20,
        alignItems: "center",
        flexWrap: "wrap",
      }}
    >
      <div>
        <span
          style={{
            display: "inline-block",
            padding: "6px 14px",
            borderRadius: 99,
            background: "rgba(255,255,255,.7)",
            fontSize: 13,
            fontWeight: 600,
            marginBottom: 12,
            color: "var(--violet)",
          }}
        >
          Semester 6 in progress
        </span>
        <h2
          style={{
            fontFamily: "var(--font-manrope), sans-serif",
            fontSize: "clamp(26px, 4vw, 38px)",
            color: "var(--ink)",
          }}
        >
          Good evening, Anjali
        </h2>
        <p style={{ margin: "6px 0 0", color: "#5a4f78", maxWidth: "42ch" }}>
          You&rsquo;ve completed {DONE_CREDITS} credits across 5 semesters. Your verified CGPA is{" "}
          {fmt(CURRENT_CGPA)}.
        </p>
      </div>
      <RingChart
        progress={progress}
        color1="#7B83E8"
        color2="#E7A9B8"
        centerLabel={`${Math.round(progress * 100)}%`}
        centerSub="of target"
      />
    </section>
  );
}
