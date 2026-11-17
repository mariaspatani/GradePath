"use client";

import { CSSProperties, ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  style?: CSSProperties;
  className?: string;
  topBorderColor?: string;
}

export default function Card({ children, style, className, topBorderColor }: CardProps) {
  return (
    <div
      className={className}
      style={{
        background: "linear-gradient(160deg, #fff, var(--pearl))",
        borderRadius: 28,
        padding: 26,
        boxShadow: "var(--raise)",
        border: "1px solid #fff",
        ...(topBorderColor ? { borderTop: `6px solid ${topBorderColor}` } : {}),
        ...style,
      }}
    >
      {children}
    </div>
  );
}
