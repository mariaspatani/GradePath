"use client";

import { CSSProperties, ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  style?: CSSProperties;
  className?: string;
  topBorderColor?: string;
  hover?: boolean;
}

export default function Card({ children, style, className, topBorderColor, hover }: CardProps) {
  return (
    <div
      className={className}
      style={{
        background: "rgba(255,255,255,.85)",
        backdropFilter: "blur(16px)",
        borderRadius: 20,
        padding: 24,
        boxShadow: "0 1px 0 rgba(255,255,255,.9) inset, 0 16px 40px -12px rgba(91,75,154,.14), 0 2px 8px rgba(91,75,154,.06)",
        border: "1px solid rgba(255,255,255,.8)",
        transition: hover ? "transform .2s, box-shadow .2s" : undefined,
        ...(topBorderColor ? { borderTop: `3px solid ${topBorderColor}` } : {}),
        ...style,
      }}
    >
      {children}
    </div>
  );
}
