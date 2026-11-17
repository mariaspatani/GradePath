"use client";

export interface DonutSlice {
  value: number;
  color: string;
  label: string;
}

interface DonutChartProps {
  slices: DonutSlice[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerSub?: string;
}

export default function DonutChart({
  slices, size = 160, thickness = 22,
  centerLabel, centerSub,
}: DonutChartProps) {
  const r = (size - thickness) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const total = slices.reduce((s, sl) => s + sl.value, 0);

  let offset = -circumference * 0.25; // start at 12 o'clock

  return (
    <div style={{ position:"relative", display:"inline-flex", alignItems:"center", justifyContent:"center" }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Grade distribution donut">
        {/* Track */}
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#e6e0f5" strokeWidth={thickness} />
        {slices.map((sl, i) => {
          const fraction = total ? sl.value / total : 0;
          const dash = circumference * fraction;
          const gap  = circumference - dash;
          const el = (
            <circle
              key={i}
              cx={cx} cy={cy} r={r}
              fill="none"
              stroke={sl.color}
              strokeWidth={thickness}
              strokeDasharray={`${dash} ${gap}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
              style={{ filter:`drop-shadow(0 3px 4px ${sl.color}55)`, transition:"stroke-dasharray .6s" }}
            />
          );
          offset += dash;
          return el;
        })}
      </svg>
      {(centerLabel || centerSub) && (
        <div style={{ position:"absolute", textAlign:"center", pointerEvents:"none" }}>
          {centerLabel && (
            <b style={{ fontFamily:"var(--font-manrope),sans-serif", fontSize:22, fontWeight:800, display:"block", lineHeight:1, color:"var(--ink)" }}>
              {centerLabel}
            </b>
          )}
          {centerSub && <small style={{ color:"var(--mute)", fontSize:11 }}>{centerSub}</small>}
        </div>
      )}
    </div>
  );
}
