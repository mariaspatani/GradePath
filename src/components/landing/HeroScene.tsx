"use client";

import { useRef, useCallback } from "react";

const LAYERS = [
  { label: "Semester 1–2", bg: "linear-gradient(135deg,#d6e9df,#f3eef6)", z: 0 },
  { label: "Semester 3–4", bg: "linear-gradient(135deg,#f6d3db,#fbeee9)", z: 50 },
  { label: "Semester 5–6", bg: "linear-gradient(135deg,#cfd3ff,#ebe6fa)", z: 100 },
  { label: "Semester 7–8", bg: "linear-gradient(135deg,#a9afff,#e6e0f5)", z: 150 },
];

export default function HeroScene() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const scene = sceneRef.current;
    const stack = stackRef.current;
    if (!scene || !stack) return;
    const r = scene.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    stack.style.transform = `rotateX(52deg) rotateZ(${-30 + x * 14}deg) scale(.9)`;
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (stackRef.current) {
      stackRef.current.style.transform = "rotateX(52deg) rotateZ(-30deg) scale(.9)";
    }
  }, []);

  return (
    <div
      ref={sceneRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        perspective: 1200,
        height: 480,
        position: "relative",
      }}
    >
      {/* 3-D layer stack */}
      <div
        ref={stackRef}
        style={{
          position: "absolute",
          inset: 0,
          transformStyle: "preserve-3d",
          transform: "rotateX(52deg) rotateZ(-30deg) scale(.9)",
          transition: "transform .25s",
        }}
      >
        {LAYERS.map((l) => (
          <div
            key={l.label}
            style={{
              position: "absolute",
              left: "18%",
              top: "14%",
              width: 260,
              height: 260,
              borderRadius: 30,
              display: "flex",
              alignItems: "flex-end",
              padding: 18,
              fontFamily: "var(--font-manrope), sans-serif",
              fontWeight: 800,
              fontSize: 22,
              color: "var(--violet)",
              boxShadow:
                "0 30px 40px -10px rgba(91,75,154,.35), 0 1px 0 #fff inset",
              border: "1px solid rgba(255,255,255,.8)",
              background: l.bg,
              transform: `translateZ(${l.z}px)`,
            }}
          >
            {l.label}
          </div>
        ))}
      </div>

      {/* Float chip: Current CGPA */}
      <div
        style={{
          position: "absolute",
          right: "2%",
          top: "8%",
          padding: "14px 18px",
          borderRadius: 20,
          background: "rgba(255,255,255,.72)",
          backdropFilter: "blur(14px)",
          boxShadow: "var(--raise)",
          border: "1px solid #fff",
          animation: "bob 6s ease-in-out infinite",
        }}
      >
        <b
          style={{
            fontFamily: "var(--font-manrope), sans-serif",
            fontWeight: 800,
            fontSize: 30,
            display: "block",
            lineHeight: 1.1,
            color: "var(--ink)",
          }}
        >
          8.31
        </b>
        <span style={{ fontSize: 13, color: "var(--mute)" }}>Current CGPA (demo)</span>
      </div>

      {/* Float chip: Target CGPA */}
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: "16%",
          padding: "14px 18px",
          borderRadius: 20,
          background: "rgba(255,255,255,.72)",
          backdropFilter: "blur(14px)",
          boxShadow: "var(--raise)",
          border: "1px solid #fff",
          animation: "bob 6s ease-in-out infinite",
          animationDelay: "-3s",
        }}
      >
        <b
          style={{
            fontFamily: "var(--font-manrope), sans-serif",
            fontWeight: 800,
            fontSize: 30,
            display: "block",
            lineHeight: 1.1,
            color: "var(--ink)",
          }}
        >
          8.50
        </b>
        <span style={{ fontSize: 13, color: "var(--mute)" }}>Target CGPA</span>
      </div>
    </div>
  );
}
