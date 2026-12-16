"use client";

export default function Logo() {
  return (
    <div style={{
      fontFamily: "var(--font-manrope), sans-serif",
      fontWeight: 800,
      fontSize: 20,
      display: "flex",
      gap: 9,
      alignItems: "center",
      letterSpacing: "-.03em",
    }}>
      {/* Mark: stacked layers icon */}
      <div style={{
        width: 32, height: 32,
        borderRadius: 10,
        background: "linear-gradient(135deg, var(--acad-1), var(--acad-2))",
        boxShadow: "0 1px 0 rgba(255,255,255,.4) inset, 0 6px 16px rgba(79,70,229,.35)",
        display: "flex", alignItems: "center", justifyContent: "center",
        flexShrink: 0,
        transform: "rotate(-6deg)",
      }}>
        <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="rgba(255,255,255,.95)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
        </svg>
      </div>
      <span style={{ color: "var(--ink)" }}>GradePath</span>
    </div>
  );
}
