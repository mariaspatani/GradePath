"use client";

import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import EmptyState from "@/components/ui/EmptyState";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import { fmt } from "@/lib/demoData";

interface Insight {
  icon: React.ReactNode;
  color: string;
  bg: string;
  title: string;
  body: string;
}

function insightIcon(path: string, color: string) {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  );
}

export default function AcademicInsights() {
  const d = useAcademicData();

  const last2 = d.semesters.slice(-2);
  const sgpaDelta = last2.length === 2 ? last2[1].sgpa - last2[0].sgpa : null;

  const totalRem = d.remCredits + d.projCredits;
  const need =
    d.targetCgpa != null && totalRem > 0
      ? (d.targetCgpa * (d.doneCredits + totalRem) - d.donePoints) / totalRem
      : null;
  const achievable = need != null && need <= 10;

  const insights: Insight[] = [];

  // 1. SGPA trend (from the student's own verified semesters)
  if (sgpaDelta !== null) {
    const up = sgpaDelta >= 0;
    insights.push({
      color: up ? "#3d7a5b" : "#8a6118",
      bg: up ? "#dcefe5" : "#fbebc8",
      icon: insightIcon(up ? "M22 7l-9.5 9.5L9 13l-7 7" : "M22 17L12.5 7.5 9 11 2 4", up ? "#3d7a5b" : "#8a6118"),
      title: up ? "SGPA is improving" : "SGPA dipped this semester",
      body: `Sem ${last2[1].sem} SGPA (${fmt(last2[1].sgpa)}) is ${Math.abs(sgpaDelta).toFixed(1)} ${up ? "above" : "below"} Sem ${last2[0].sem} (${fmt(last2[0].sgpa)}).`,
    });
  }

  // 2. CGPA vs target (only when both a CGPA and a target exist)
  if (d.currentCgpa != null && d.targetCgpa != null) {
    insights.push({
      color: "var(--violet)", bg: "var(--lav)",
      icon: insightIcon("M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.31-8.86l-2.38-.56-.03-.01c-.82-.19-1.33-.59-1.33-1.07 0-.6.74-1 1.86-1 1.17 0 1.9.47 1.9 1.19h1.85c0-1.52-1.27-2.6-3.14-2.6V6h-1.33v1.09C8.3 7.4 7 8.44 7 9.9c0 1.3.97 2.14 2.68 2.55l2.38.55c.9.21 1.4.63 1.4 1.17 0 .66-.8 1.1-2 1.1-1.3 0-2.1-.53-2.1-1.3H7.5c0 1.6 1.33 2.65 3.21 2.65V18h1.33v-1.08c1.98-.3 3.14-1.36 3.14-2.86 0-1.37-1.01-2.26-2.87-2.68z", "var(--violet)"),
      title: d.currentCgpa >= d.targetCgpa ? "CGPA on target" : "CGPA approaching target",
      body: `Your current CGPA (${fmt(d.currentCgpa)}) is ${d.currentCgpa >= d.targetCgpa ? "at or above" : "approaching"} your target of ${fmt(d.targetCgpa)}.`,
    });
  }

  // 3. Required future performance (only when a target and remaining credits exist)
  if (need != null) {
    insights.push({
      color: achievable ? "#3d7a5b" : "#c0392b",
      bg: achievable ? "#dcefe5" : "#fde8e8",
      icon: insightIcon("M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11", achievable ? "#3d7a5b" : "#c0392b"),
      title: achievable ? "Target is achievable" : "Target needs review",
      body: achievable
        ? `You need an average SGPA of ${fmt(need)} over the remaining ${totalRem} credits to reach ${fmt(d.targetCgpa ?? 0)}.`
        : `The required SGPA (${fmt(need)}) exceeds the maximum. Consider revising your target.`,
    });
  }

  // 4. Subject improvement opportunity (lowest-graded subject)
  const weakest = d.subjectRecords
    .filter((s) => s.gradePoint < 8)
    .sort((a, b) => a.gradePoint - b.gradePoint)[0];

  if (weakest) {
    insights.push({
      color: "#8a6118", bg: "#fbebc8",
      icon: insightIcon("M12 20h9M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z", "#8a6118"),
      title: "Opportunity to improve",
      body: `${weakest.name} (${weakest.grade}, ${weakest.gradePoint} GP) has the most room for improvement.`,
    });
  }

  if (insights.length === 0) {
    return (
      <Card>
        <SectionHeader title="Academic Insights" sub="Based on your verified results" />
        <EmptyState
          compact
          title="No insights yet"
          message="Add your semester results to see personalised academic insights here."
        />
      </Card>
    );
  }

  return (
    <Card>
      <SectionHeader title="Academic Insights" sub="Based on your verified results" />
      <div style={{ display: "grid", gap: 12 }}>
        {insights.map((ins, i) => (
          <div key={i} style={{
            display: "flex", gap: 12, padding: "12px 14px", borderRadius: 16,
            background: ins.bg, alignItems: "flex-start",
          }}>
            <div style={{
              width: 34, height: 34, borderRadius: 10, background: "rgba(255,255,255,.6)",
              display: "grid", placeItems: "center", flexShrink: 0,
            }}>
              {ins.icon}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 13, color: "var(--ink)", marginBottom: 3 }}>{ins.title}</div>
              <div style={{ fontSize: 12, color: ins.color, lineHeight: 1.5 }}>{ins.body}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
