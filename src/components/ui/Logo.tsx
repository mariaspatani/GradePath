"use client";

export default function Logo() {
  return (
    <div
      style={{
        fontFamily: "var(--font-manrope), sans-serif",
        fontWeight: 800,
        fontSize: 22,
        display: "flex",
        gap: 10,
        alignItems: "center",
      }}
    >
      <span
        style={{
          width: 30,
          height: 30,
          borderRadius: 10,
          background: "linear-gradient(135deg, var(--peri), var(--rose))",
          boxShadow: "var(--raise)",
          display: "block",
          transform: "rotate(-8deg)",
          flexShrink: 0,
        }}
      />
      GradePath
    </div>
  );
}
