"use client";

import { useRef, useCallback } from "react";
import Card from "@/components/ui/Card";
import {
  CURRENT_CGPA,
  DEFAULT_TARGET,
  PROJ_SGPA,
  SEMESTERS,
  fmt,
} from "@/lib/demoData";

interface Metric {
  label: string;
  value: string;
  tag: string;
  tagClass: "act" | "proj" | "goal";
  valueColor?: string;
}

const METRICS: Metric[] = [
  {
    label: "Current CGPA",
    value: fmt(CURRENT_CGPA),
    tag: "Verified",
    tagClass: "act",
  },
  {
    label: `Latest SGPA (Sem ${SEMESTERS.length})`,
    value: fmt(SEMESTERS[SEMESTERS.length - 1].sgpa),
    tag: "Verified",
    tagClass: "act",
  },
  {
    label: "Sem 6 SGPA",
    value: fmt(PROJ_SGPA),
    tag: "Projected",
    tagClass: "proj",
    valueColor: "#8a6118",
  },
  {
    label: "Target CGPA",
    value: fmt(DEFAULT_TARGET, 1),
    tag: "Your goal",
    tagClass: "goal",
    valueColor: "var(--violet)",
  },
];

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
              fontSize: 44,
              fontWeight: 800,
              lineHeight: 1.1,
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
      {METRICS.map((m) => (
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
