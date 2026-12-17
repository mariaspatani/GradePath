"use client";

import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { useAcademicData } from "@/lib/context/AcademicDataContext";

const TITLE_STYLE: React.CSSProperties = {
  fontFamily: "var(--font-manrope), sans-serif",
  fontSize: 18,
  marginBottom: 14,
  color: "var(--ink)",
};

export default function CGPAChart() {
  const d = useAcademicData();

  // Build cumulative CGPA points from verified semesters.
  const pts: number[] = [];
  let cumPts = 0;
  let cumCr = 0;
  d.semesters.forEach((s) => {
    cumPts += s.sgpa * s.credits;
    cumCr += s.credits;
    if (cumCr > 0) pts.push(cumPts / cumCr);
  });
  // Projected point (only when a projection exists).
  if (d.projSgpa != null && d.projCredits > 0 && d.doneCredits + d.projCredits > 0) {
    pts.push(
      (d.donePoints + d.projSgpa * d.projCredits) / (d.doneCredits + d.projCredits)
    );
  }

  if (pts.length < 2) {
    return (
      <Card>
        <h3 style={TITLE_STYLE}>CGPA progress</h3>
        <EmptyState
          compact
          title="Not enough results to plot"
          message="Add at least two semesters of results to see your CGPA progression."
        />
      </Card>
    );
  }

  const W = 560;
  const H = 210;
  const count = pts.length;
  const xFn = (i: number) => 40 + i * (W - 70) / (count - 1);
  const yFn = (v: number) => H - 30 - ((v - 7.4) / (9 - 7.4)) * (H - 60);

  const linePath = pts.map((v, i) => `${i ? "L" : "M"}${xFn(i)},${yFn(v)}`).join("");
  const areaPath = `${linePath}L${xFn(count - 1)},${H - 30}L${xFn(0)},${H - 30}Z`;

  const gridLines = [7.5, 8, 8.5];

  return (
    <Card>
      <h3 style={TITLE_STYLE}>CGPA progress</h3>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-label="CGPA progression across semesters"
      >
        <defs>
          <linearGradient id="area-fill" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#7B83E8" stopOpacity="0.4" />
            <stop offset="1" stopColor="#7B83E8" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {gridLines.map((v) => (
          <g key={v}>
            <line
              x1="40"
              x2={W - 30}
              y1={yFn(v)}
              y2={yFn(v)}
              stroke="#e6e0f5"
            />
            <text x="4" y={yFn(v) + 4} fontSize="11" fill="#6E6585">
              {v}
            </text>
          </g>
        ))}

        {/* Area fill */}
        <path d={areaPath} fill="url(#area-fill)" />

        {/* Glow shadow line */}
        <path
          d={linePath}
          fill="none"
          stroke="#E7A9B8"
          strokeWidth="9"
          opacity="0.5"
          transform="translate(0,7)"
          strokeLinecap="round"
        />

        {/* Main line */}
        <path
          d={linePath}
          fill="none"
          stroke="#5B4B9A"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data points */}
        {pts.map((v, i) => {
          const isProj = d.projSgpa != null && i === count - 1;
          return (
            <g key={i}>
              <circle
                cx={xFn(i)}
                cy={yFn(v)}
                r="7"
                fill={isProj ? "#fff4dc" : "#fff"}
                stroke={isProj ? "#E3B25C" : "#5B4B9A"}
                strokeWidth="3"
                strokeDasharray={isProj ? "3 3" : undefined}
              />
              <text
                x={xFn(i)}
                y={H - 8}
                fontSize="11"
                textAnchor="middle"
                fill="#6E6585"
              >
                S{i + 1}
              </text>
            </g>
          );
        })}
      </svg>
      {d.projSgpa != null && (
        <p style={{ fontSize: 13, color: "var(--mute)", marginTop: 14 }}>
          Dashed point is a projection.
        </p>
      )}
    </Card>
  );
}
