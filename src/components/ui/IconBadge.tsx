"use client";
import { ReactNode } from "react";

interface IconBadgeProps {
  children: ReactNode;
  color?: string;
  size?: number;
}

export default function IconBadge({ children, color = "var(--lav)", size = 46 }: IconBadgeProps) {
  return (
    <div style={{
      width: size, height: size, borderRadius: size * 0.33,
      display:"grid", placeItems:"center", flexShrink:0,
      background: color, boxShadow:"var(--inset)",
    }}>
      {children}
    </div>
  );
}
