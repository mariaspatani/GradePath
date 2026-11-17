"use client";

interface ProgressBarProps {
  value: number; // 0–1
  color?: string;
  height?: number;
  animated?: boolean;
}

export default function ProgressBar({ value, color = "var(--peri)", height = 8, animated = true }: ProgressBarProps) {
  const p = Math.min(Math.max(value, 0), 1);
  return (
    <div style={{
      height, borderRadius: 99, background:"var(--lav)",
      boxShadow:"var(--inset)", overflow:"hidden", position:"relative",
    }}>
      <div style={{
        height:"100%", borderRadius:99,
        background:`linear-gradient(90deg,${color},${color}cc)`,
        width:`${p*100}%`,
        boxShadow:`0 2px 8px ${color}66`,
        transition: animated ? "width .6s cubic-bezier(.2,.8,.2,1)" : "none",
      }} />
    </div>
  );
}
