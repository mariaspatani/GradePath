"use client";

/**
 * src/components/landing/LandingPage.tsx
 *
 * The common GradePath landing page rendered at "/".
 * Introduces BOTH modules (Academic + Career) on one page and links to the
 * module selection page at "/modules".
 */

import { useRef, useCallback, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Logo from "@/components/ui/Logo";

/* Hydration-safe "is client" flag — false during SSR, true after mount,
   without the setState-in-effect pattern (React Compiler friendly). */
const subscribeNoop = () => () => {};
const useIsClient = () => useSyncExternalStore(subscribeNoop, () => true, () => false);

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

/* ── 3D illustration: Academic ─────────────────────────────────────────── */
function AcademicScene() {
  const layers = [
    { label: "Sem 1–2", bg: "linear-gradient(135deg,#d6e9df,#f3eef6)", z: 0 },
    { label: "Sem 3–4", bg: "linear-gradient(135deg,#f6d3db,#fbeee9)", z: 46 },
    { label: "Sem 5–6", bg: "linear-gradient(135deg,#cfd3ff,#ebe6fa)", z: 92 },
    { label: "Sem 7–8", bg: "linear-gradient(135deg,#a9afff,#e6e0f5)", z: 138 },
  ];
  return (
    <div style={{
      position: "relative", height: 300, perspective: 1000,
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <div style={{
        position: "relative", width: 210, height: 210,
        transformStyle: "preserve-3d",
        transform: "rotateX(54deg) rotateZ(-28deg)",
        animation: "cardFloat 7s ease-in-out infinite",
      }}>
        {layers.map((l) => (
          <div key={l.label} style={{
            position: "absolute", inset: 0, borderRadius: 26,
            display: "flex", alignItems: "flex-end", padding: 16,
            fontFamily: "var(--font-manrope),sans-serif",
            fontWeight: 800, fontSize: 18, color: "var(--violet)",
            background: l.bg,
            border: "1px solid rgba(255,255,255,.85)",
            boxShadow: "0 30px 40px -12px rgba(91,75,154,.4), 0 1px 0 #fff inset",
            transform: `translateZ(${l.z}px)`,
          }}>
            {l.label}
          </div>
        ))}
      </div>

      {/* Floating chips */}
      <div style={{
        position: "absolute", right: 6, top: 10,
        padding: "12px 16px", borderRadius: 18,
        background: "rgba(255,255,255,.8)", backdropFilter: "blur(14px)",
        border: "1px solid #fff", boxShadow: "var(--raise)",
        animation: "bob 6s ease-in-out infinite",
      }}>
        <b style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 24, display: "block", lineHeight: 1.1, color: "var(--ink)" }}>8.31</b>
        <span style={{ fontSize: 12, color: "var(--mute)" }}>Current CGPA</span>
      </div>
      <div style={{
        position: "absolute", left: 0, bottom: 16,
        padding: "12px 16px", borderRadius: 18,
        background: "rgba(255,255,255,.8)", backdropFilter: "blur(14px)",
        border: "1px solid #fff", boxShadow: "var(--raise)",
        animation: "bob 6s ease-in-out infinite", animationDelay: "-3s",
      }}>
        <b style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 24, display: "block", lineHeight: 1.1, color: "var(--ink)" }}>8.50</b>
        <span style={{ fontSize: 12, color: "var(--mute)" }}>Target CGPA</span>
      </div>
    </div>
  );
}

/* ── 3D illustration: Career ───────────────────────────────────────────── */
function CareerScene() {
  const skills = [
    { label: "React", pct: 86 },
    { label: "Python", pct: 78 },
    { label: "SQL", pct: 64 },
  ];
  return (
    <div style={{
      position: "relative", height: 300, perspective: 1000,
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <div style={{
        position: "relative", width: 220, height: 270,
        transformStyle: "preserve-3d",
        transform: "rotateY(-22deg) rotateX(8deg)",
        animation: "cardFloat 6s ease-in-out infinite",
      }}>
        <div style={{
          position: "absolute", inset: 0, borderRadius: 24,
          background: "linear-gradient(160deg,#ffffff,#f0fdfa)",
          border: "1px solid rgba(255,255,255,.9)",
          boxShadow: "0 34px 50px -16px rgba(13,148,136,.45), 0 1px 0 #fff inset",
          padding: 22, display: "flex", flexDirection: "column", gap: 12,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: "linear-gradient(135deg,var(--career-3),var(--career-1))" }} />
            <div style={{ flex: 1 }}>
              <div style={{ height: 9, width: "70%", borderRadius: 6, background: "var(--career-3)", opacity: .5 }} />
              <div style={{ height: 7, width: "45%", borderRadius: 6, background: "var(--mute)", opacity: .25, marginTop: 6 }} />
            </div>
          </div>
          {skills.map((s) => (
            <div key={s.label}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700, color: "var(--mute)", marginBottom: 4 }}>
                <span>{s.label}</span><span>{s.pct}%</span>
              </div>
              <div style={{ height: 8, borderRadius: 6, background: "var(--lav)", overflow: "hidden" }}>
                <div style={{ width: `${s.pct}%`, height: "100%", borderRadius: 6, background: "linear-gradient(90deg,var(--career-3),var(--career-1))" }} />
              </div>
            </div>
          ))}
          <div style={{ marginTop: "auto", height: 34, borderRadius: 10, background: "linear-gradient(135deg,var(--career-3),var(--career-1))", display: "grid", placeItems: "center", color: "#fff", fontWeight: 700, fontSize: 12 }}>
            Resume Score · 82/100
          </div>
        </div>
      </div>

      <div style={{
        position: "absolute", right: -4, top: 24,
        padding: "12px 16px", borderRadius: 18,
        background: "rgba(255,255,255,.85)", backdropFilter: "blur(14px)",
        border: "1px solid #fff", boxShadow: "var(--raise)",
        animation: "bob 5.5s ease-in-out infinite",
      }}>
        <b style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 22, display: "block", lineHeight: 1.1, color: "var(--career-1)" }}>Top 18%</b>
        <span style={{ fontSize: 12, color: "var(--mute)" }}>Readiness</span>
      </div>
      <div style={{
        position: "absolute", left: -6, bottom: 20,
        padding: "10px 15px", borderRadius: 16,
        background: "rgba(255,255,255,.85)", backdropFilter: "blur(14px)",
        border: "1px solid #fff", boxShadow: "var(--raise)",
        animation: "bob 6.5s ease-in-out infinite", animationDelay: "-2s",
        display: "flex", alignItems: "center", gap: 8,
      }}>
        <span style={{ fontSize: 18 }}>✨</span>
        <span style={{ fontSize: 12, fontWeight: 700, color: "var(--mute)" }}>3 improvement tips</span>
      </div>
    </div>
  );
}

/* ── Feature preview card ──────────────────────────────────────────────── */
function PreviewCard({ accent, icon, title, body }: {
  accent: string; icon: string; title: string; body: string;
}) {
  return (
    <div
      className="lp-preview"
      style={{
        background: "rgba(255,255,255,.86)",
        backdropFilter: "blur(14px)",
        borderRadius: 20, padding: 22,
        border: "1px solid rgba(255,255,255,.85)",
        boxShadow: "0 1px 0 rgba(255,255,255,.9) inset, 0 16px 40px -14px rgba(91,75,154,.18)",
        transition: "transform .22s cubic-bezier(.2,.8,.2,1), box-shadow .22s",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-6px)";
        e.currentTarget.style.boxShadow = `0 1px 0 rgba(255,255,255,.9) inset, 0 28px 56px -18px ${accent}55`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "0 1px 0 rgba(255,255,255,.9) inset, 0 16px 40px -14px rgba(91,75,154,.18)";
      }}
    >
      <div style={{
        width: 46, height: 46, borderRadius: 15, display: "grid", placeItems: "center",
        background: `${accent}1f`, marginBottom: 14, fontSize: 22,
      }}>
        {icon}
      </div>
      <h3 style={{ fontFamily: "var(--font-manrope),sans-serif", fontSize: 18, color: "var(--ink)", marginBottom: 6 }}>{title}</h3>
      <p style={{ margin: 0, color: "var(--mute)", fontSize: 14, lineHeight: 1.55 }}>{body}</p>
    </div>
  );
}

const ACADEMIC_PREVIEWS = [
  { icon: "📊", title: "CGPA Predictor", body: "See what each upcoming semester needs to reach your target." },
  { icon: "🎯", title: "Target Planner", body: "Set a CGPA goal and plan the SGPA required across your credits." },
  { icon: "📈", title: "Performance Analytics", body: "Track semester trends and grade distribution at a glance." },
];

const CAREER_PREVIEWS = [
  { icon: "📄", title: "Resume Analyser", body: "Score your resume, spot missing sections and fix weak spots." },
  { icon: "🧭", title: "Skills Assessment", body: "Discover your strongest skills and where to level up next." },
  { icon: "✨", title: "Improvement Tips", body: "Get actionable suggestions to boost your career readiness." },
];

/* ── Main landing page ───────────────────────────────────────────────────── */
export default function LandingPage() {
  const router = useRouter();
  const heroRef = useRef<HTMLDivElement>(null);
  const [mousePos, setMousePos] = useState({ x: 0.5, y: 0.5 });
  const mounted = useIsClient();

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const r = heroRef.current?.getBoundingClientRect();
    if (!r) return;
    setMousePos({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
  }, []);

  const goModules = () => router.push("/modules");

  return (
    <div ref={heroRef} onMouseMove={handleMouseMove} style={{ minHeight: "100vh", position: "relative", overflow: "hidden" }}>

      {/* ── Parallax orb layer ── */}
      <div style={{
        position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none",
        transform: mounted ? `translate(${(mousePos.x - 0.5) * -22}px, ${(mousePos.y - 0.5) * -14}px)` : "none",
        transition: "transform .8s cubic-bezier(.2,.8,.2,1)",
      }}>
        <Orb size={520} top="-12%" left="-6%"  color="rgba(167,139,250,.25)" delay={0} duration={10} />
        <Orb size={420} top="16%"  left="72%"  color="rgba(110,231,183,.2)"  delay={2} duration={12} />
        <Orb size={360} top="58%"  left="-8%"  color="rgba(231,169,184,.22)" delay={4} duration={9}  />
        <Orb size={320} top="76%"  left="74%"  color="rgba(167,139,250,.18)" delay={1} duration={11} />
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
              onClick={() => router.push("/login")}
              className="lp-navlink"
              style={{ background: "none", border: 0, color: "var(--mute)", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
            >
              Sign in
            </button>
            <button
              className="btn"
              style={{ padding: "11px 22px", fontSize: 14 }}
              onClick={goModules}
            >
              Get Started
            </button>
          </div>
        </nav>

        {/* ── Hero ── */}
        <section style={{
          maxWidth: 1180, margin: "0 auto", padding: "48px 28px 24px",
          display: "grid", gridTemplateColumns: "1.05fr .95fr", gap: 40, alignItems: "center",
        }} className="lp-hero">
          <div style={{ animation: mounted ? "fadeUp .7s ease both" : "none" }}>
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "7px 18px", borderRadius: 99,
              background: "rgba(255,255,255,.75)", backdropFilter: "blur(12px)",
              border: "1px solid rgba(124,58,237,.2)",
              fontSize: 13, fontWeight: 700, color: "var(--violet)",
              marginBottom: 24, boxShadow: "0 2px 12px rgba(124,58,237,.1)",
            }}>
              <span style={{ fontSize: 16 }}>✨</span>
              Academics &amp; Career, together
            </div>

            <h1 style={{
              fontFamily: "var(--font-manrope),sans-serif",
              fontSize: "clamp(40px, 5.4vw, 66px)",
              fontWeight: 800, lineHeight: 1.02, letterSpacing: "-.04em",
              color: "var(--ink)", marginBottom: 18,
            }}>
              Plan Your Academics.{" "}
              <span style={{
                background: "linear-gradient(135deg, var(--acad-1), var(--acad-2), var(--career-1))",
                backgroundSize: "220% 220%",
                animation: "gradShift 5s ease infinite",
                WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
              }}>
                Build Your Career.
              </span>
            </h1>

            <p style={{ fontSize: "clamp(16px,1.6vw,19px)", color: "var(--mute)", maxWidth: "50ch", lineHeight: 1.65, marginBottom: 30 }}>
              GradePath brings your semester performance and your professional profile into one
              place — track SGPA and CGPA, plan your target, then analyse your resume and skills to
              get career-ready.
            </p>

            <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
              <button className="btn" style={{ padding: "15px 32px", fontSize: 16 }} onClick={goModules}>
                Get Started
                <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
              <button className="btn-soft" style={{ padding: "15px 28px", fontSize: 16 }} onClick={() => router.push("/modules")}>
                Explore Modules
              </button>
            </div>
          </div>

          {/* Illustration cluster */}
          <div style={{
            position: "relative",
            animation: mounted ? "fadeUp .9s .12s ease both" : "none",
          }} className="lp-scenes">
            <div className="lp-scene lp-scene-academic" style={{
              borderRadius: 30,
              background: "linear-gradient(160deg, rgba(237,233,254,.9), rgba(221,214,254,.7))",
              border: "1px solid rgba(255,255,255,.9)",
              boxShadow: "var(--glow-acad), 0 24px 50px -18px rgba(79,70,229,.4)",
            }}>
              <div style={{ padding: "14px 20px 0", fontWeight: 800, fontSize: 13, color: "var(--acad-1)", letterSpacing: ".02em" }}>
                🎓 Academic Intelligence
              </div>
              <AcademicScene />
            </div>
            <div className="lp-scene lp-scene-career" style={{
              borderRadius: 30,
              background: "linear-gradient(160deg, rgba(204,251,241,.9), rgba(167,243,208,.65))",
              border: "1px solid rgba(255,255,255,.9)",
              boxShadow: "var(--glow-career), 0 24px 50px -18px rgba(13,148,136,.4)",
            }}>
              <div style={{ padding: "14px 20px 0", fontWeight: 800, fontSize: 13, color: "var(--career-1)", letterSpacing: ".02em" }}>
                💼 Career Intelligence
              </div>
              <CareerScene />
            </div>
          </div>
        </section>

        {/* ── Module previews ── */}
        <section style={{ maxWidth: 1180, margin: "0 auto", padding: "40px 28px 20px" }}>
          <div style={{ textAlign: "center", marginBottom: 34 }}>
            <h2 style={{ fontFamily: "var(--font-manrope),sans-serif", fontSize: "clamp(26px,3vw,36px)", color: "var(--ink)", marginBottom: 10 }}>
              Two modules. One path forward.
            </h2>
            <p style={{ color: "var(--mute)", maxWidth: "56ch", margin: "0 auto", fontSize: 16 }}>
              Start with Academic to master your grades, or jump into Career to sharpen your profile.
              Switch between them anytime.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 26 }} className="lp-grid">
            {/* Academic */}
            <div>
              <div style={{
                display: "flex", alignItems: "center", gap: 12, marginBottom: 16,
              }}>
                <span style={{
                  display: "inline-flex", alignItems: "center", gap: 8,
                  padding: "6px 14px", borderRadius: 99, fontSize: 13, fontWeight: 700,
                  color: "var(--acad-1)", background: "rgba(79,70,229,.1)", border: "1px solid rgba(79,70,229,.2)",
                }}>🎓 Academic Intelligence</span>
              </div>
              <div style={{ display: "grid", gap: 16 }}>
                {ACADEMIC_PREVIEWS.map((f) => (
                  <PreviewCard key={f.title} accent="#4F46E5" icon={f.icon} title={f.title} body={f.body} />
                ))}
              </div>
            </div>

            {/* Career */}
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                <span style={{
                  display: "inline-flex", alignItems: "center", gap: 8,
                  padding: "6px 14px", borderRadius: 99, fontSize: 13, fontWeight: 700,
                  color: "var(--career-1)", background: "rgba(13,148,136,.1)", border: "1px solid rgba(13,148,136,.22)",
                }}>💼 Career Intelligence</span>
              </div>
              <div style={{ display: "grid", gap: 16 }}>
                {CAREER_PREVIEWS.map((f) => (
                  <PreviewCard key={f.title} accent="#0D9488" icon={f.icon} title={f.title} body={f.body} />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── CTA band ── */}
        <section style={{ maxWidth: 1180, margin: "0 auto", padding: "30px 28px 60px" }}>
          <div style={{
            borderRadius: 30, padding: "44px 36px", textAlign: "center",
            background: "linear-gradient(120deg,#cdd1ff,#ece3f7 55%,#d6f5ec)",
            border: "1px solid #fff", boxShadow: "var(--raise)",
          }}>
            <h2 style={{ fontFamily: "var(--font-manrope),sans-serif", fontSize: "clamp(24px,3vw,32px)", color: "var(--ink)", marginBottom: 12 }}>
              Ready to plan your path?
            </h2>
            <p style={{ color: "#5a4f78", margin: "0 auto 24px", maxWidth: "46ch", fontSize: 16 }}>
              Jump straight in with demo data, or sign in to use your own records.
            </p>
            <button className="btn" style={{ padding: "15px 36px", fontSize: 16 }} onClick={goModules}>
              Get Started
              <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </section>

        {/* ── Footer ── */}
        <footer style={{ textAlign: "center", color: "var(--mute)", fontSize: 13, padding: "0 22px 44px" }}>
          GradePath · Scenario-based estimates only · Not affiliated with KTU
        </footer>
      </div>

      <style>{`
        .lp-hero { grid-template-columns: 1.05fr .95fr; }
        .lp-scenes { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
        .lp-navlink:hover { color: var(--ink) !important; }
        @media (max-width: 980px) {
          .lp-hero { grid-template-columns: 1fr !important; }
          .lp-grid { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 560px) {
          .lp-scenes { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
