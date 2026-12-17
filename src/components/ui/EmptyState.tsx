"use client";

import type { ReactNode } from "react";
import Card from "@/components/ui/Card";

interface EmptyStateProps {
  title: string;
  message?: string;
  action?: ReactNode;
  /** Compact variant for use inside a section/card rather than a full page. */
  compact?: boolean;
}

function DefaultIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={40}
      height={40}
      fill="none"
      stroke="var(--lav)"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
      <path d="M6 12v5c3 3 9 3 12 0v-5" />
    </svg>
  );
}

export default function EmptyState({
  title,
  message,
  action,
  compact,
}: EmptyStateProps) {
  const inner = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        gap: 10,
        padding: compact ? "20px 12px" : "32px 16px",
      }}
    >
      <DefaultIcon />
      <div
        style={{
          fontFamily: "var(--font-manrope),sans-serif",
          fontWeight: 800,
          fontSize: 16,
          color: "var(--ink)",
        }}
      >
        {title}
      </div>
      {message && (
        <div
          style={{
            fontSize: 13,
            color: "var(--mute)",
            maxWidth: "46ch",
            lineHeight: 1.6,
          }}
        >
          {message}
        </div>
      )}
      {action}
    </div>
  );

  // Compact states drop the surrounding Card so they sit inside an existing one.
  return compact ? inner : <Card>{inner}</Card>;
}
