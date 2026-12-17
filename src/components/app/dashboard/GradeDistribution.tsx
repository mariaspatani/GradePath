"use client";

import Card from "@/components/ui/Card";
import DonutChart from "@/components/ui/DonutChart";
import SectionHeader from "@/components/ui/SectionHeader";
import DemoBadge from "@/components/ui/DemoBadge";
import EmptyState from "@/components/ui/EmptyState";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import { useAppMode } from "@/lib/context/AppModeContext";
import { GRADE_COLORS } from "@/lib/demoData";

export default function GradeDistribution() {
  const d = useAcademicData();
  const { mode } = useAppMode();

  // Count grades across the student's own verified subjects.
  const counts: Record<string, number> = {};
  d.subjectRecords.forEach((s) => {
    counts[s.grade] = (counts[s.grade] ?? 0) + 1;
  });

  const ORDER = ["S", "A+", "A", "B+", "B", "C", "D", "F"];
  const slices = ORDER
    .filter((g) => counts[g])
    .map((g) => ({ label: g, value: counts[g], color: GRADE_COLORS[g] ?? "#aaa" }));

  const total = d.subjectRecords.length;

  if (total === 0) {
    return (
      <Card>
        <SectionHeader title="Grade Distribution" />
        <EmptyState
          compact
          title="No grades to show"
          message="Your grade distribution will appear once your results are added."
        />
      </Card>
    );
  }

  return (
    <Card>
      <SectionHeader
        title="Grade Distribution"
        action={mode === "demo" ? <DemoBadge /> : undefined}
      />
      <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
        <DonutChart
          slices={slices}
          size={160}
          thickness={22}
          centerLabel={`${total}`}
          centerSub="subjects"
        />
        <div style={{ flex: 1, minWidth: 160 }}>
          {slices.map((sl) => (
            <div key={sl.label} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <div style={{ width: 12, height: 12, borderRadius: 3, background: sl.color, flexShrink: 0, boxShadow: `0 2px 4px ${sl.color}66` }} />
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontWeight: 700, fontSize: 13, color: "var(--ink)" }}>
                    Grade {sl.label}
                  </span>
                  <span style={{ fontSize: 12, color: "var(--mute)" }}>
                    {sl.value} &nbsp;·&nbsp; {Math.round(sl.value / total * 100)}%
                  </span>
                </div>
                <div style={{ marginTop: 4, height: 5, borderRadius: 99, background: "var(--lav)", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${sl.value / total * 100}%`, background: sl.color, borderRadius: 99, transition: "width .6s" }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
