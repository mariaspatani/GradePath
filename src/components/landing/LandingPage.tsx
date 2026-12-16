"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import Logo from "@/components/ui/Logo";

interface LandingPageProps {
  onOpenApp: () => void;
}

/* ── Orb helper ─────────────────────────────────────────────────────────── */
function Orb({ size, top, left, color, delay = 0, duration = 8 }: {
  size: number; top: string; left: string;
  color: string; delay?: number; duration?: number;
}) {
  return (
    <div style={{
      position: "absolute", width: size, height: size,
      borderRadius: "50%", top, left,
      background: color, filter: `blur(${size * 0.4}px)`,
      animation: `orbPulse ${duration}s ease-in-out ${delay}s infinite`,
      pointerEvents: "none",
    }} />
  );
}

/* ── Feature pill ───────────────────────────────────────────────────────── */
function Pill({ icon, label, color }: { icon: string; label: string; color: string }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 8,
      padding: "9px 16px", borderRadius: 99,
      background: `${color}14`,
      border: `1px solid ${color}30`,
      fontSize: 13, fontWeight: 600, color,
      whiteSpace: "nowrap",
    }}>
      <span style={{ fontSize: 16 }}>{icon}</span>
      {label}
    </div>
  );
}

/* ── Module card ─────────────────────────────────────────────────────────── */
function ModuleCard({
  title, tagline, icon, features,
  gradient, btnClass, btnLabel, accentColor,
  onClick, hovered, onHover, onLeave,
}: {
  title: string; tagline: string; icon: string;
  features: { icon: string; label: string }[];
  gradient: string; btnClass: string; btnLabel: string; accentColor: string;
  onClick: () => void;
  hovered: boolean; onHover: () => void; onLeave: () => void;
}) {
  return (
    <div
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      style={{
        position: "relative",
        borderRadius: 28,
        padding: 2,
        background: hovered
          ? `linear-gradient(135deg, ${accentColor}60, ${accentColor}20)`
          : "rgba(255,255,255,.12)",
        transition: "all .3s cubic-bezier(.2,.8,.2,1)",
        transform: hovered ? "translateY(-8px) scale(1.01)" : "translateY(0) scale(1)",
        boxShadow: hovered
          ? `0 32px 64px -16px ${accentColor}40, 0 8px 24px rgba(0,0,0,.12)`
          : "0 8px 32px rgba(0,0,0,.08)",
        cursor: "pointer",
      }}
      onClick={onClick}
    >
      <div style={{
        borderRadius: 26,
        background: "rgba(255,255,255,.92)",
        backdropFilter: "blur(16px)",
        padding: "32px 28px 28px",
        display: "flex", flexDirection: "column", gap: 20,
        height: "100%",
      }}>
        {/* Illustration area */}
        <div style={{
          borderRadius: 20,
          background: gradient,
          height: 160,
          display: "flex", alignItems: "center", justifyContent: "center",
          position: "relative", overflow: "hidden",
        }}>
          {/* Decorative circles */}
          <div style={{
            position: "absolute", width: 120, height: 120, borderRadius: "50%",
            background: "rgba(255,255,255,.2)", right: -20, top: -20,
          }} />
          <div style={{
            position: "absolute", width: 80, height: 80, borderRadius: "50%",
            background: "rgba(255,255,255,.15)", left: 20, bottom: -20,
          }} />
          <span style={{
            fontSize: 68,
            filter: "drop-shadow(0 8px 16px rgba(0,0,0,.12))",
            animation: hovered ? "bob 3s ease-in-out infinite" : "none",
            display: "block",
          }}>{icon}</span>
        </div>

        {/* Title */}
        <div>
          <h3 style={{
            fontFamily: "var(--font-manrope),sans-serif",
            fontSize: 24, fontWeight: 800,
            color: "var(--ink)", marginBottom: 6,
          }}>{title}</h3>
          <p style={{ fontSize: 14, color: "var(--mute)", margin: 0, lineHeight: 1.5 }}>
            {tagline}
          </p>
        </div>

        {/* Feature pills */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {features.map(f => (
            <Pill key={f.label} icon={f.icon} label={f.label} color={accentColor} />
          ))}
        </div>

        {/* CTA */}
        <button
          className={btnClass}
          style={{ width: "100%", justifyContent: "center", marginTop: 4 }}
          onClick={e => { e.stopPropagation(); onClick(); }}
        >
          {btnLabel}
          <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7"/>
          </svg>
        </button>
      </div>
    </div>
  );
}

/* ── Main landing page ───────────────────────────────────────────────────── */
export default function LandingPage({ onOpenApp }: LandingPageProps) {
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0.5, y: 0.5 });
  const heroRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const r = heroRef.current?.getBoundingClientRect();
    if (!r) return;
    setMousePos({
      x: (e.clientX - r.left) / r.width,
      y: (e.clientY - r.top) / r.height,
    });
  }, []);

  return (
    <div ref={heroRef} onMouseMove={handleMouseMove} style={{ minHeight: "100vh", position: "relative", overflow: "hidden" }}>

      {/* ── Parallax orb layer ── */}
      <div style={{
        position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none",
        transform: mounted ? `translate(${(mousePos.x - 0.5) * -20}px, ${(mousePos.y - 0.5) * -12}px)` : "none",
        transition: "transform .8s cubic-bezier(.2,.8,.2,1)",
      }}>
        <Orb size={500} top="-10%" left="-5%"  color="rgba(167,139,250,.25)" delay={0} duration={10} />
        <Orb size={400} top="20%" left="70%"  color="rgba(110,231,183,.2)"  delay={2} duration={12} />
        <Orb size={350} top="60%" left="-8%"  color="rgba(231,169,184,.22)" delay={4} duration={9}  />
        <Orb size={300} top="75%" left="75%"  color="rgba(167,139,250,.18)" delay={1} duration={11} />
      </div>

      <div style={{ position: "relative", zIndex: 1 }}>
        {/* ── Nav ── */}
        <nav style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          padding: "20px 32px", maxWidth: 1280, margin: "0 auto",
        }}>
          <Logo />
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <button
              className="btn-soft"
              style={{ padding: "9px 20px", fontSize: 14, borderRadius: 14 }}
              onClick={onOpenApp}
            >
              Open Demo
            </button>
          </div>
        </nav>

        {/* ── Hero ── */}
        <section style={{
          textAlign: "center",
          padding: "60px 24px 20px",
          maxWidth: 780, margin: "0 auto",
          animation: mounted ? "fadeUp .7s ease both" : "none",
        }}>
          {/* Badge */}
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            padding: "7px 18px", borderRadius: 99,
            background: "rgba(255,255,255,.75)", backdropFilter: "blur(12px)",
            border: "1px solid rgba(124,58,237,.2)",
            fontSize: 13, fontWeight: 700, color: "var(--violet)",
            marginBottom: 28, boxShadow: "0 2px 12px rgba(124,58,237,.1)",
          }}>
            <span style={{ fontSize: 16 }}>✨</span>
            Welcome to GradePath
          </div>

          <h1 style={{
            fontFamily: "var(--font-manrope), sans-serif",
            fontSize: "clamp(42px, 7vw, 76px)",
            fontWeight: 800,
            lineHeight: 1.0,
            color: "var(--ink)",
            marginBottom: 10,
            letterSpacing: "-.04em",
          }}>
            Choose{" "}
            <span style={{
              background: "linear-gradient(135deg, var(--acad-1), var(--acad-2), var(--career-1))",
              backgroundSize: "200% 200%",
              animation: "gradShift 4s ease infinite",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}>
              Your
            </span>{" "}
            Module
          </h1>

          <p style={{
            fontSize: "clamp(16px,2vw,19px)",
            color: "var(--mute)",
            margin: "16px auto 0",
            maxWidth: "52ch",
            lineHeight: 1.65,
          }}>
            Start with sample data or your own. You can switch between modules anytime.
          </p>
        </section>

        {/* ── Module cards ── */}
        <section style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 24,
          maxWidth: 900, margin: "40px auto 0",
          padding: "0 24px 80px",
          animation: mounted ? "fadeUp .8s .15s ease both" : "none",
          animationFillMode: "both",
        }}>
          <ModuleCard
            title="Academic"
            tagline="SGPA, CGPA, scenarios, and your target planner — all in one place."
            icon="🎓"
            features={[
              { icon: "📊", label: "CGPA Predictor" },
              { icon: "🎯", label: "Target Planner" },
              { icon: "📈", label: "Performance Analytics" },
            ]}
            gradient="linear-gradient(135deg, #EDE9FE 0%, #DDD6FE 55%, #C4B5FD 100%)"
            btnClass="btn"
            btnLabel="Open Academic"
            accentColor="#4F46E5"
            hovered={hoveredCard === "academic"}
            onHover={() => setHoveredCard("academic")}
            onLeave={() => setHoveredCard(null)}
            onClick={onOpenApp}
          />

          <ModuleCard
            title="Career"
            tagline="Resume, portfolio and opportunities — all in one place."
            icon="💼"
            features={[
              { icon: "📄", label: "Resume Analyser" },
              { icon: "🎯", label: "Skills Assessment" },
              { icon: "✨", label: "Improvement Tips" },
            ]}
            gradient="linear-gradient(135deg, #CCFBF1 0%, #A7F3D0 55%, #6EE7B7 100%)"
            btnClass="btn-career"
            btnLabel="View Career"
            accentColor="#0D9488"
            hovered={hoveredCard === "career"}
            onHover={() => setHoveredCard("career")}
            onLeave={() => setHoveredCard(null)}
            onClick={onOpenApp}
          />
        </section>

        {/* ── Footer ── */}
        <footer style={{
          textAlign: "center",
          color: "var(--mute)",
          fontSize: 13,
          padding: "0 22px 40px",
        }}>
          GradePath · Scenario-based estimates only · Not affiliated with KTU
        </footer>
      </div>

      <style>{`
        @media (max-width: 700px) {
          section[style*="grid-template-columns"] {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
