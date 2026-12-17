"use client";

import { useRef, useCallback } from "react";
import Card from "@/components/ui/Card";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import { fmt } from "@/lib/demoData";

const NA = "Not available";

interface Metric {
  label: string;
  value: string;
  tag: string;
  tagClass: "act" | "proj" | "goal";
  valueColor?: string;
}

const TAG_STYLES: Record<Metric["tagClass"], React.CSSProperties> = {
  act: {
    background: "#dcefe5",
    color: "#3d7a5b",
  },
  proj: {
    background: "#fbebc8",
    color: "#8a6118",
    border: "1px dashed #e3b25c",
  },
  goal: {
    background: "var(--lav)",
    color: "var(--violet)",
  },
};

function MetricCard({ metric }: { metric: Metric }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const isNa = metric.value === NA;

  const onMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const c = cardRef.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    c.style.transform = `rotateY(${x * 12}deg) rotateX(${-y * 12}deg) translateZ(6px)`;
  }, []);

  const onMouseLeave = useCallback(() => {
    if (cardRef.current) cardRef.current.style.transform = "";
  }, []);

  return (
    <div style={{ perspective: 700 }}>
      <div ref={cardRef} onMouseMove={onMouseMove} onMouseLeave={onMouseLeave}
        style={{ transformStyle: "preserve-3d", transition: "transform .15s" }}
      >
        <Card style={{ padding: 20 }}>
          <small style={{ color: "var(--mute)", fontWeight: 600, fontSize: 13 }}>
            {metric.label}
          </small>
          <div
            style={{
              fontFamily: "var(--font-manrope), sans-serif",
              fontSize: isNa ? 20 : 44,
              fontWeight: 800,
              lineHeight: isNa ? 2.2 : 1.1,
              marginTop: 6,
              color: metric.valueColor ?? "var(--ink)",
            }}
          >
            {metric.value}
          </div>
          <span
            style={{
              display: "inline-block",
              fontSize: 12,
              fontWeight: 600,
              padding: "3px 10px",
              borderRadius: 99,
              marginTop: 6,
              ...TAG_STYLES[metric.tagClass],
            }}
          >
            {metric.tag}
          </span>
        </Card>
      </div>
    </div>
  );
}

export default function MetricCards() {
  const d = useAcademicData();

  const metrics: Metric[] = [
    {
      label: "Current CGPA",
      value: d.currentCgpa != null ? fmt(d.currentCgpa) : NA,
      tag: "Verified",
      tagClass: "act",
    },
    {
      label: d.latestSem != null ? `Latest SGPA (Sem ${d.latestSem})` : "Latest SGPA",
      value: d.latestSgpa != null ? fmt(d.latestSgpa) : NA,
      tag: "Verified",
      tagClass: "act",
    },
    {
      label: d.currentSemester != null ? `Sem ${d.currentSemester} SGPA` : "Projected SGPA",
      value: d.projSgpa != null ? fmt(d.projSgpa) : NA,
      tag: "Projected",
      tagClass: "proj",
      valueColor: "#8a6118",
    },
    {
      label: "Target CGPA",
      value: d.targetCgpa != null ? fmt(d.targetCgpa, 1) : NA,
      tag: "Your goal",
      tagClass: "goal",
      valueColor: "var(--violet)",
    },
  ];

  return (
    <div
      className="metrics-grid"
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(4, 1fr)",
        gap: 18,
        margin: "22px 0",
      }}
    >
      {metrics.map((m) => (
        <MetricCard key={m.label} metric={m} />
      ))}
      <style>{`
        @media (max-width: 900px) {
          .metrics-grid { grid-template-columns: 1fr 1fr !important; }
        }
      `}</style>
    </div>
  );
}
