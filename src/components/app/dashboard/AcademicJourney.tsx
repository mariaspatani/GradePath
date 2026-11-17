"use client";

import Card from "@/components/ui/Card";
import { SEMESTERS, PROJ_SGPA, PROJ_CREDITS, fmt } from "@/lib/demoData";

export default function AcademicJourney() {
  return (
    <Card>
      <h3
        style={{
          fontFamily: "var(--font-manrope), sans-serif",
          fontSize: 18,
          marginBottom: 14,
          color: "var(--ink)",
        }}
      >
        Academic journey
      </h3>
      <div
        style={{
          display: "flex",
          gap: 14,
          alignItems: "flex-end",
          height: 230,
          overflowX: "auto",
          padding: "8px 6px 4px",
        }}
      >
        {/* Verified semesters */}
        {SEMESTERS.map((s) => {
          const barH = (s.sgpa - 6) * 60;
          return (
            <div
              key={s.sem}
              style={{
                flex: 1,
                minWidth: 64,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "flex-end",
                gap: 6,
                height: "100%",
                fontSize: 12,
                color: "var(--mute)",
                textAlign: "center",
              }}
            >
              <b
                style={{
                  fontFamily: "var(--font-manrope), sans-serif",
                  fontWeight: 800,
                  fontSize: 15,
                  color: "var(--ink)",
                }}
              >
                {fmt(s.sgpa)}
              </b>
              <div
                style={{
                  width: 44,
                  height: barH,
                  borderRadius: "10px 10px 6px 6px",
                  background:
                    "linear-gradient(90deg,#8d94f0,#b9bdff 60%,#7B83E8)",
                  boxShadow:
                    "8px 6px 0 -1px #c8c1e6,0 14px 16px -6px rgba(91,75,154,.4)",
                  position: "relative",
                  transformOrigin: "bottom",
                  animation: "grow .9s cubic-bezier(.2,.8,.2,1) both",
                }}
              >
                <div
                  style={{
                    content: "",
                    position: "absolute",
                    left: 0,
                    right: 0,
                    top: -8,
                    height: 12,
                    borderRadius: 10,
                    background: "#dfe1ff",
                  }}
                />
              </div>
              <span>
                S{s.sem}
                <br />
                {s.credits} cr
              </span>
            </div>
          );
        })}

        {/* Projected sem */}
        {(() => {
          const barH = (PROJ_SGPA - 6) * 60;
          return (
            <div
              style={{
                flex: 1,
                minWidth: 64,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "flex-end",
                gap: 6,
                height: "100%",
                fontSize: 12,
                color: "var(--mute)",
                textAlign: "center",
              }}
            >
              <b
                style={{
                  fontFamily: "var(--font-manrope), sans-serif",
                  fontWeight: 800,
                  fontSize: 15,
                  color: "var(--ink)",
                }}
              >
                {fmt(PROJ_SGPA)}
              </b>
              <div
                style={{
                  width: 44,
                  height: barH,
                  borderRadius: "10px 10px 6px 6px",
                  background:
                    "repeating-linear-gradient(135deg,#fbe8c0 0 8px,#fff4dc 8px 16px)",
                  boxShadow: "8px 6px 0 -1px #efd9a4",
                  position: "relative",
                  transformOrigin: "bottom",
                  animation: "grow .9s cubic-bezier(.2,.8,.2,1) both",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    top: -8,
                    height: 12,
                    borderRadius: 10,
                    background: "#fff4dc",
                  }}
                />
              </div>
              <span>
                S6 est.
                <br />
                {PROJ_CREDITS} cr
              </span>
            </div>
          );
        })()}
      </div>
    </Card>
  );
}
