"use client";

import { useAcademicData } from "@/lib/context/AcademicDataContext";

interface DashboardFiltersProps {
  activeSem: string;
  onSemChange: (s: string) => void;
}

export default function DashboardFilters({ activeSem, onSemChange }: DashboardFiltersProps) {
  const d = useAcademicData();

  // Build semester options from the student's own records — never hardcoded.
  const options = ["All semesters", ...d.semesters.map((s) => `Sem ${s.sem}`)];
  if (d.currentSemester != null && !options.includes(`Sem ${d.currentSemester}`)) {
    options.push(`Sem ${d.currentSemester}`);
  }

  const selectStyle: React.CSSProperties = {
    padding: "7px 14px", borderRadius: 12, border: "1px solid rgba(91,75,154,.2)",
    background: "rgba(255,255,255,.8)", color: "var(--ink)", fontSize: 13, fontWeight: 600,
    boxShadow: "var(--raise)", cursor: "pointer", outline: "none",
    backdropFilter: "blur(8px)",
  };

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap",
      padding: "12px 20px", borderRadius: 20,
      background: "rgba(255,255,255,.65)", backdropFilter: "blur(12px)",
      boxShadow: "var(--raise)", border: "1px solid #fff",
      marginBottom: 18,
    }}>
      <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="var(--mute)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 3H2l8 9.46V19l4 2V12.46z" />
      </svg>
      <span style={{ fontSize: 13, fontWeight: 600, color: "var(--mute)" }}>Filter</span>

      <select value={activeSem} onChange={(e) => onSemChange(e.target.value)} style={selectStyle} aria-label="Semester filter">
        {options.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>

      {d.isEmpty && (
        <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--mute)" }}>
          No results recorded yet
        </span>
      )}
    </div>
  );
}
