"use client";

import { useSyncExternalStore } from "react";
import RingChart from "@/components/ui/RingChart";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import { fmt } from "@/lib/demoData";

const subscribeNoop = () => () => {};
const useLocalGreeting = (): string =>
  useSyncExternalStore(
    subscribeNoop,
    () => {
      const hour = new Date().getHours();
      if (hour < 12) return "Good morning";
      if (hour < 17) return "Good afternoon";
      return "Good evening";
    },
    () => "Welcome"
  );

export default function WelcomeBanner() {
  const d = useAcademicData();
  const greeting = useLocalGreeting();

  const { currentCgpa, targetCgpa } = d;
  const showRing = currentCgpa != null && targetCgpa != null;
  const progress =
    currentCgpa != null && targetCgpa != null && targetCgpa > 0
      ? Math.min(currentCgpa / targetCgpa, 1)
      : 0;

  const badge = d.currentSemester
    ? `Semester ${d.currentSemester} in progress`
    : d.latestSem
    ? `Up to Semester ${d.latestSem}`
    : "No semester data yet";

  const summary = d.isEmpty
    ? "No academic results have been added yet. Add your semester results or upload a marksheet to get started."
    : `You've completed ${d.doneCredits} credit${d.doneCredits === 1 ? "" : "s"} across ${
        d.semesters.length
      } semester${d.semesters.length === 1 ? "" : "s"}${
        d.currentCgpa != null ? `. Your verified CGPA is ${fmt(d.currentCgpa)}.` : "."
      }`;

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
          {badge}
        </span>
        <h2
          style={{
            fontFamily: "var(--font-manrope), sans-serif",
            fontSize: "clamp(26px, 4vw, 38px)",
            color: "var(--ink)",
          }}
        >
          {greeting}, {d.studentName ?? "Student"}!
        </h2>
        <p style={{ margin: "6px 0 0", color: "#5a4f78", maxWidth: "46ch" }}>
          {summary}
        </p>
      </div>
      {showRing && (
        <RingChart
          progress={progress}
          color1="#7B83E8"
          color2="#E7A9B8"
          centerLabel={`${Math.round(progress * 100)}%`}
          centerSub="of target"
        />
      )}
    </section>
  );
}
