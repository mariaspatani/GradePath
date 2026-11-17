"use client";

import Card from "@/components/ui/Card";

const FEATURES = [
  {
    icon: (
      <svg viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="var(--violet)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </svg>
    ),
    title: "Know where you stand",
    body: "Actual results and projections are always shown apart, so you never mistake an estimate for a verified grade.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="var(--violet)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 6h16M4 12h10M4 18h6" />
      </svg>
    ),
    title: "Compare scenarios",
    body: "Try different outcomes for the current semester and see the effect on SGPA and CGPA side by side.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="var(--violet)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    ),
    title: "Plan your target",
    body: "Set a CGPA goal and get the SGPA needed across your remaining credits.",
  },
];

export default function FeatureCards() {
  return (
    <section
      id="feat"
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: 22,
        paddingBottom: 70,
      }}
    >
      {FEATURES.map((f) => (
        <Card key={f.title}>
          {/* Icon badge */}
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: 15,
              display: "grid",
              placeItems: "center",
              marginBottom: 16,
              boxShadow: "var(--inset)",
              background: "var(--lav)",
            }}
          >
            {f.icon}
          </div>
          <h3
            style={{
              fontFamily: "var(--font-manrope), sans-serif",
              fontSize: 20,
              marginBottom: 8,
              color: "var(--ink)",
            }}
          >
            {f.title}
          </h3>
          <p style={{ margin: 0, color: "var(--mute)", fontSize: 15 }}>{f.body}</p>
        </Card>
      ))}

      {/* Responsive override */}
      <style>{`
        @media (max-width: 900px) {
          #feat { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}
