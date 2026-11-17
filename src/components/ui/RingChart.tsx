"use client";

interface RingChartProps {
  /** Progress 0–1 */
  progress: number;
  color1: string;
  color2: string;
  centerLabel: string;
  centerSub: string;
  size?: number;
}

export default function RingChart({
  progress,
  color1,
  color2,
  centerLabel,
  centerSub,
  size = 180,
}: RingChartProps) {
  const r = 70;
  const L = 2 * Math.PI * r;
  const p = Math.min(progress, 1);

  return (
    <div style={{ display: "grid", placeItems: "center", position: "relative" }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 180 180"
        role="img"
        aria-label={`${Math.round(p * 100)}% progress`}
      >
        <defs>
          <linearGradient id={`rg-${color1.replace("#", "")}`} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor={color1} />
            <stop offset="1" stopColor={color2} />
          </linearGradient>
        </defs>
        {/* Track */}
        <circle cx="90" cy="90" r={r} fill="none" stroke="#e6e0f5" strokeWidth="20" />
        {/* Fill */}
        <circle
          cx="90"
          cy="90"
          r={r}
          fill="none"
          stroke={`url(#rg-${color1.replace("#", "")})`}
          strokeWidth="20"
          strokeLinecap="round"
          strokeDasharray={L}
          strokeDashoffset={L * (1 - p)}
          transform="rotate(-90 90 90)"
          style={{
            filter: "drop-shadow(0 6px 6px rgba(91,75,154,.35))",
            transition: "stroke-dashoffset .6s",
          }}
        />
      </svg>
      <div
        style={{
          position: "absolute",
          textAlign: "center",
          pointerEvents: "none",
        }}
      >
        <b
          style={{
            fontFamily: "var(--font-manrope), sans-serif",
            fontSize: 36,
            fontWeight: 800,
            display: "block",
            lineHeight: 1,
            color: "var(--ink)",
          }}
        >
          {centerLabel}
        </b>
        <small style={{ color: "var(--mute)", fontSize: 13 }}>{centerSub}</small>
      </div>
    </div>
  );
}
