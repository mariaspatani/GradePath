"use client";
import { ReactNode } from "react";

interface SectionHeaderProps {
  title: string;
  sub?: string;
  action?: ReactNode;
}

export default function SectionHeader({ title, sub, action }: SectionHeaderProps) {
  return (
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:18, gap:12, flexWrap:"wrap" }}>
      <div>
        <h3 style={{ fontFamily:"var(--font-manrope),sans-serif", fontSize:18, fontWeight:800, color:"var(--ink)", margin:0 }}>
          {title}
        </h3>
        {sub && <p style={{ margin:"4px 0 0", fontSize:13, color:"var(--mute)" }}>{sub}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
