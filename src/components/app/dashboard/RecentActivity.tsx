"use client";

import Card from "@/components/ui/Card";

const ACTIVITY = [
  { text: "Sem 5 results verified", when: "2 days ago" },
  { text: "Sem 6 internal marks updated", when: "5 days ago" },
  { text: "Target CGPA set to 8.5", when: "1 week ago" },
];

export default function RecentActivity() {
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
        Recent activity
      </h3>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 10 }}>
        {ACTIVITY.map((a) => (
          <li
            key={a.text}
            style={{
              display: "flex",
              gap: 12,
              padding: "12px 14px",
              borderRadius: 16,
              background: "var(--pearl)",
              boxShadow: "var(--inset)",
              fontSize: 14,
              justifyContent: "space-between",
              color: "var(--ink)",
            }}
          >
            <span>{a.text}</span>
            <span style={{ color: "var(--mute)", whiteSpace: "nowrap" }}>
              {a.when}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
