"use client";

import Logo from "@/components/ui/Logo";
import HeroScene from "./HeroScene";
import FeatureCards from "./FeatureCards";

interface LandingPageProps {
  onOpenApp: () => void;
}

export default function LandingPage({ onOpenApp }: LandingPageProps) {
  const scrollToFeat = () => {
    document.getElementById("feat")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div>
      <div style={{ maxWidth: 1180, margin: "0 auto", padding: "0 22px" }}>
        {/* Nav */}
        <nav
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "20px 0",
          }}
        >
          <Logo />
          <button className="btn-soft" onClick={onOpenApp}>
            Open demo
          </button>
        </nav>

        {/* Hero */}
        <section
          className="hero-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "1.05fr 1fr",
            gap: 30,
            alignItems: "center",
            padding: "40px 0 80px",
          }}
        >
          <div>
            <h1
              style={{
                fontFamily: "var(--font-manrope), sans-serif",
                fontSize: "clamp(40px, 6vw, 74px)",
                lineHeight: 1.02,
                fontWeight: 800,
                color: "var(--ink)",
              }}
            >
              Your academic journey, visualised.
            </h1>
            <p
              style={{
                maxWidth: "46ch",
                color: "var(--mute)",
                fontSize: 18,
                margin: "22px 0 32px",
              }}
            >
              Track SGPA and CGPA, test &ldquo;what if&rdquo; exam outcomes, and see
              exactly what each upcoming semester needs to reach your target.
              Built first for KTU engineering students.
            </p>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
              <button className="btn" onClick={onOpenApp}>
                Explore the dashboard
              </button>
              <button className="btn-soft" onClick={scrollToFeat}>
                See what it does
              </button>
            </div>
          </div>
          <HeroScene />
        </section>

        {/* Feature cards */}
        <FeatureCards />
      </div>

      <footer
        style={{
          textAlign: "center",
          color: "var(--mute)",
          fontSize: 14,
          padding: "30px 22px 50px",
        }}
      >
        GradePath · Scenario-based estimates, not guaranteed results.
        Demonstration data only.
      </footer>

      {/* Responsive */}
      <style>{`
        @media (max-width: 900px) {
          .hero-grid {
            grid-template-columns: 1fr !important;
            padding-bottom: 40px !important;
          }
        }
      `}</style>
    </div>
  );
}
