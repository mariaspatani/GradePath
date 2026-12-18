"use client";

/**
 * src/components/landing/ModuleSelect.tsx
 *
 * Module selection page rendered at "/modules".
 * Two independent modules — Academic Intelligence and Career Intelligence —
 * each with its own theme, feature list and Demo / Real entry points.
 */

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Logo from "@/components/ui/Logo";
import { clearIntendedPath, saveIntendedPath } from "@/lib/navigation";

/* Hydration-safe "is client" flag — see LandingPage. */
const subscribeNoop = () => () => {};
const useIsClient = () => useSyncExternalStore(subscribeNoop, () => true, () => false);

interface ModuleDef {
  id: "academic" | "career";
  title: string;
  tagline: string;
  icon: string;
  features: { icon: string; label: string }[];
  gradient: string;
  accent: string;
  demoHref: string;
  realHref: string;
  buttonClass: string;
}

const MODULES: ModuleDef[] = [
  {
    id: "academic",
    title: "Academic Intelligence",
    tagline: "SGPA, CGPA, scenarios and your target planner — all in one place.",
    icon: "🎓",
    features: [
      { icon: "📊", label: "CGPA Predictor" },
      { icon: "🎯", label: "Target Planner" },
      { icon: "📈", label: "Performance Analytics" },
    ],
    gradient: "linear-gradient(135deg, #EDE9FE 0%, #DDD6FE 55%, #C4B5FD 100%)",
    accent: "#4F46E5",
    demoHref: "/academic/demo",
    realHref: "/academic/real",
    buttonClass: "btn",
  },
  {
    id: "career",
    title: "Career Intelligence",
    tagline: "Resume analysis, skills assessment and improvement tips — in one place.",
    icon: "💼",
    features: [
      { icon: "📄", label: "Resume Analyser" },
      { icon: "🧭", label: "Skills Assessment" },
      { icon: "✨", label: "Improvement Tips" },
    ],
    gradient: "linear-gradient(135deg, #CCFBF1 0%, #A7F3D0 55%, #6EE7B7 100%)",
    accent: "#0D9488",
    demoHref: "/career/demo",
    realHref: "/career/real",
    buttonClass: "btn-career",
  },
];

function Pill({ icon, label, color }: { icon: string; label: string; color: string }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 8,
      padding: "9px 16px", borderRadius: 99,
      background: `${color}14`, border: `1px solid ${color}30`,
      fontSize: 13, fontWeight: 600, color, whiteSpace: "nowrap",
    }}>
      <span style={{ fontSize: 16 }}>{icon}</span>
      {label}
    </div>
  );
}

function ModuleCard({ m }: { m: ModuleDef }) {
  const router = useRouter();
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "relative", borderRadius: 28, padding: 2,
        background: hovered
          ? `linear-gradient(135deg, ${m.accent}60, ${m.accent}20)`
          : "rgba(255,255,255,.12)",
        transition: "all .3s cubic-bezier(.2,.8,.2,1)",
        transform: hovered ? "translateY(-8px) scale(1.01)" : "translateY(0) scale(1)",
        boxShadow: hovered
          ? `0 32px 64px -16px ${m.accent}40, 0 8px 24px rgba(0,0,0,.12)`
          : "0 8px 32px rgba(0,0,0,.08)",
      }}
    >
      <div style={{
        borderRadius: 26, background: "rgba(255,255,255,.92)",
        backdropFilter: "blur(16px)", padding: "32px 28px 28px",
        display: "flex", flexDirection: "column", gap: 20, height: "100%",
      }}>
        {/* Illustration area */}
        <div style={{
          borderRadius: 20, background: m.gradient, height: 150,
          display: "flex", alignItems: "center", justifyContent: "center",
          position: "relative", overflow: "hidden",
        }}>
          <div style={{ position: "absolute", width: 120, height: 120, borderRadius: "50%", background: "rgba(255,255,255,.2)", right: -20, top: -20 }} />
          <div style={{ position: "absolute", width: 80, height: 80, borderRadius: "50%", background: "rgba(255,255,255,.15)", left: 20, bottom: -20 }} />
          <span style={{
            fontSize: 64, filter: "drop-shadow(0 8px 16px rgba(0,0,0,.12))",
            animation: hovered ? "bob 3s ease-in-out infinite" : "none", display: "block",
          }}>{m.icon}</span>
        </div>

        {/* Title */}
        <div>
          <h3 style={{ fontFamily: "var(--font-manrope),sans-serif", fontSize: 24, fontWeight: 800, color: "var(--ink)", marginBottom: 6 }}>{m.title}</h3>
          <p style={{ fontSize: 14, color: "var(--mute)", margin: 0, lineHeight: 1.5 }}>{m.tagline}</p>
        </div>

        {/* Feature pills */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {m.features.map((f) => (
            <Pill key={f.label} icon={f.icon} label={f.label} color={m.accent} />
          ))}
        </div>

        {/* CTAs */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 4 }}>
          <button
            className={m.buttonClass}
            style={{ justifyContent: "center", padding: "13px 0", fontSize: 14 }}
            onClick={() => {
              clearIntendedPath();
              router.push(m.demoHref);
            }}
          >
            Try Demo
          </button>
          <button
            className="btn-soft"
            style={{ justifyContent: "center", padding: "13px 0", fontSize: 14 }}
            onClick={() => {
              saveIntendedPath(m.realHref);
              router.push(m.realHref);
            }}
          >
            Use Real Data
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ModuleSelect() {
  const router = useRouter();
  const mounted = useIsClient();

  return (
    <div style={{ minHeight: "100vh", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "relative", zIndex: 1 }}>
        {/* Nav */}
        <nav style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          padding: "20px 32px", maxWidth: 1280, margin: "0 auto",
        }}>
          <button onClick={() => router.push("/")} style={{ background: "none", border: 0, cursor: "pointer", padding: 0 }}>
            <Logo />
          </button>
          <button
            className="btn-soft"
            style={{ padding: "9px 20px", fontSize: 14, borderRadius: 14 }}
            onClick={() => router.push("/")}
          >
            ← Home
          </button>
        </nav>

        {/* Hero */}
        <section style={{
          textAlign: "center", padding: "40px 24px 20px", maxWidth: 780, margin: "0 auto",
          animation: mounted ? "fadeUp .7s ease both" : "none",
        }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            padding: "7px 18px", borderRadius: 99,
            background: "rgba(255,255,255,.75)", backdropFilter: "blur(12px)",
            border: "1px solid rgba(124,58,237,.2)",
            fontSize: 13, fontWeight: 700, color: "var(--violet)",
            marginBottom: 24, boxShadow: "0 2px 12px rgba(124,58,237,.1)",
          }}>
            <span style={{ fontSize: 16 }}>✨</span>
            Welcome to GradePath
          </div>

          <h1 style={{
            fontFamily: "var(--font-manrope),sans-serif",
            fontSize: "clamp(38px,6vw,64px)", fontWeight: 800, lineHeight: 1.02,
            color: "var(--ink)", marginBottom: 12, letterSpacing: "-.04em",
          }}>
            Choose Your{" "}
            <span style={{
              background: "linear-gradient(135deg, var(--acad-1), var(--acad-2), var(--career-1))",
              backgroundSize: "200% 200%", animation: "gradShift 4s ease infinite",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
            }}>
              Module
            </span>
          </h1>

          <p style={{ fontSize: "clamp(15px,2vw,18px)", color: "var(--mute)", margin: "14px auto 0", maxWidth: "54ch", lineHeight: 1.65 }}>
            Start with sample data or your own. Each module keeps its own dashboard, navigation and data —
            you can switch between them anytime.
          </p>
        </section>

        {/* Module cards */}
        <section style={{
          display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: 26, maxWidth: 940, margin: "36px auto 0", padding: "0 24px 80px",
          animation: mounted ? "fadeUp .8s .12s ease both" : "none",
        }}>
          {MODULES.map((m) => <ModuleCard key={m.id} m={m} />)}
        </section>

        <footer style={{ textAlign: "center", color: "var(--mute)", fontSize: 13, padding: "0 22px 40px" }}>
          GradePath · Scenario-based estimates only · Not affiliated with KTU
        </footer>
      </div>
    </div>
  );
}
