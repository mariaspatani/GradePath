"use client";

import { useRouter } from "next/navigation";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import RingChart from "@/components/ui/RingChart";
import DemoBadge from "@/components/ui/DemoBadge";
import EmptyState from "@/components/ui/EmptyState";
import { useAppMode } from "@/lib/context/AppModeContext";
import { useCareer } from "@/lib/context/CareerContext";
import { CAREER_PROFILE, careerReadiness } from "@/lib/careerDemoData";
import type { CareerTab } from "@/lib/types";

interface CareerDashboardProps {
  onTabChange: (tab: CareerTab) => void;
}

function MetricCard({ label, value, sub, accent }: { label: string; value: string; sub: string; accent: string }) {
  return (
    <Card style={{ padding: 20 }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".05em" }}>{label}</div>
      <div style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 30, color: accent, margin: "8px 0 2px", lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 12, color: "var(--mute)" }}>{sub}</div>
    </Card>
  );
}

export default function CareerDashboard({ onTabChange }: CareerDashboardProps) {
  const router = useRouter();
  const { mode, user } = useAppMode();
  const { analysis, resumeName, analysedAt } = useCareer();

  const studentName = mode === "demo"
    ? CAREER_PROFILE.name
    : user?.display_name ?? user?.email ?? "Student";

  if (!analysis) {
    return (
      <div style={{ display: "grid", gap: 18 }}>
        <section style={{
          borderRadius: 28, padding: 30, position: "relative", overflow: "hidden",
          background: "linear-gradient(120deg,#cdf7ec,#e7f6ef 55%,#e6e0f5)",
          boxShadow: "var(--raise)", border: "1px solid #fff",
        }}>
          <span style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            padding: "6px 14px", borderRadius: 99, background: "rgba(255,255,255,.7)",
            fontSize: 13, fontWeight: 700, marginBottom: 12, color: "var(--career-1)",
          }}>
            💼 Career Intelligence · Real Mode
          </span>
          <h2 style={{ fontFamily: "var(--font-manrope),sans-serif", fontSize: "clamp(24px,4vw,32px)", color: "var(--ink)", margin: 0 }}>
            Welcome, {studentName}
          </h2>
          <p style={{ margin: "8px 0 0", color: "#4f5b6b", maxWidth: "52ch", fontSize: 14, lineHeight: 1.6 }}>
            Upload your resume (PDF, DOCX, or TXT) to get an AI-powered career readiness score,
            skills breakdown, and personalized improvement recommendations.
          </p>
        </section>

        <Card>
          <EmptyState
            title="No resume analysed yet"
            message="Your Career Dashboard will populate with your real resume score, strongest skills, missing skills, and AI recommendations once you analyse your first resume."
            action={
              <button
                className="btn-career"
                style={{ padding: "12px 24px", fontSize: 14 }}
                onClick={() => onTabChange("resume")}
              >
                Upload &amp; Analyse Resume →
              </button>
            }
          />
        </Card>
      </div>
    );
  }

  const r = careerReadiness(analysis);
  const presentSections = analysis.sections.filter((s) => s.present);
  const matchedSkills = analysis.skills.filter((s) => s.inResume);
  const topSkills = [...matchedSkills].sort((a, b) => b.level - a.level).slice(0, 6);
  const missingSkills = analysis.missingSkills ?? [];
  const targetRole = mode === "demo"
    ? CAREER_PROFILE.targetRole
    : analysis.targetRole ?? "Software / Engineering Role";

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Welcome banner */}
      <section style={{
        borderRadius: 28, padding: 30, position: "relative", overflow: "hidden",
        background: "linear-gradient(120deg,#cdf7ec,#e7f6ef 55%,#e6e0f5)",
        boxShadow: "var(--raise)", border: "1px solid #fff",
        display: "flex", justifyContent: "space-between", gap: 20, alignItems: "center", flexWrap: "wrap",
      }}>
        <div>
          <span style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            padding: "6px 14px", borderRadius: 99, background: "rgba(255,255,255,.7)",
            fontSize: 13, fontWeight: 700, marginBottom: 12, color: "var(--career-1)",
          }}>
            💼 Career Intelligence {mode === "demo" && <DemoBadge />}
            {analysis.engine !== "rule-based" && (
              <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: "#d1fae5", color: "#065f46" }}>
                {analysis.engine === "gemini" ? "Gemini AI" : "Groq AI"}
              </span>
            )}
          </span>
          <h2 style={{ fontFamily: "var(--font-manrope),sans-serif", fontSize: "clamp(24px,4vw,34px)", color: "var(--ink)" }}>
            Career readiness, {studentName}
          </h2>
          <p style={{ margin: "8px 0 0", color: "#4f5b6b", maxWidth: "48ch" }}>
            Targeting <b>{targetRole}</b>. Latest analysis of{" "}
            <b>{resumeName ?? "your resume"}</b>{analysedAt ? ` (${analysedAt})` : ""} found {r.skillsFound} skills across {r.presentSections}/{r.totalSections} resume sections.
          </p>
        </div>
        <RingChart
          progress={r.readiness / 100}
          color1="#34D399"
          color2="#0D9488"
          centerLabel={`${r.readiness}%`}
          centerSub="readiness"
        />
      </section>

      {/* Metric cards */}
      <div className="cgrid4" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
        <MetricCard label="Resume Score" value={`${analysis.score}/100`} sub={analysis.grade} accent="var(--career-1)" />
        <MetricCard label="Skills Found" value={`${r.skillsFound}`} sub="Recognised in resume" accent="var(--career-1)" />
        <MetricCard label="Sections" value={`${r.presentSections}/${r.totalSections}`} sub="Present" accent="var(--career-1)" />
        <MetricCard label="Suggestions" value={`${r.suggestions}`} sub="Improvements to make" accent="var(--career-1)" />
      </div>

      {/* Resume completeness + top/missing skills */}
      <div className="cgrid2" style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 18 }}>
        <Card>
          <SectionHeader
            title="Resume Completeness"
            sub="Sections detected in your resume"
            action={
              <button className="btn-career" style={{ padding: "9px 18px", fontSize: 13 }} onClick={() => onTabChange("resume")}>
                Analyse Resume
              </button>
            }
          />
          <div style={{ display: "grid", gap: 12 }}>
            {analysis.sections.map((s) => (
              <div key={s.id}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 600, color: "var(--ink)", marginBottom: 5 }}>
                  <span>{s.label}</span>
                  <span style={{ color: s.present ? "var(--career-1)" : "var(--mute)" }}>{s.present ? "Present" : "Missing"}</span>
                </div>
                <div style={{ height: 8, borderRadius: 6, background: "var(--lav)", overflow: "hidden" }}>
                  <div style={{
                    width: s.present ? "100%" : "0%", height: "100%", borderRadius: 6,
                    background: s.present ? "linear-gradient(90deg,var(--career-3),var(--career-1))" : "transparent",
                    transition: "width .5s",
                  }} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <SectionHeader title="Skills Overview" sub="Strongest &amp; missing skills" />
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 8 }}>
            Strongest Skills
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
            {topSkills.map((s) => (
              <span key={s.name} style={{
                padding: "6px 12px", borderRadius: 99, fontSize: 12, fontWeight: 600,
                background: "rgba(13,148,136,.1)", border: "1px solid rgba(13,148,136,.22)", color: "var(--career-1)",
              }}>
                {s.name}
              </span>
            ))}
            {topSkills.length === 0 && <span style={{ fontSize: 13, color: "var(--mute)" }}>No skills detected yet.</span>}
          </div>

          {missingSkills.length > 0 && (
            <>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 8 }}>
                Missing / Recommended Skills
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
                {missingSkills.slice(0, 6).map((sk) => (
                  <span key={sk} style={{
                    padding: "5px 11px", borderRadius: 99, fontSize: 12, fontWeight: 600,
                    background: "rgba(227,178,92,.14)", border: "1px solid rgba(227,178,92,.35)", color: "#8a6118",
                  }}>
                    + {sk}
                  </span>
                ))}
              </div>
            </>
          )}

          <button className="btn-soft" style={{ padding: "10px 18px", fontSize: 13 }} onClick={() => onTabChange("skills")}>
            View full skills assessment →
          </button>
        </Card>
      </div>

      {/* Readiness summary + suggestions preview */}
      <div className="cgrid2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
        <Card topBorderColor="var(--career-1)">
          <SectionHeader title="Career Readiness Summary" sub="Where you stand right now" />
          <p style={{ margin: 0, fontSize: 14, color: "var(--mute)", lineHeight: 1.7 }}>
            {analysis.readinessSummary ? (
              analysis.readinessSummary
            ) : (
              <>
                Your profile is <b style={{ color: "var(--career-1)" }}>{r.readiness}%</b> career-ready. You have strong
                coverage in {presentSections.length} resume sections. Focus on the{" "}
                <b>{analysis.suggestions.filter((s) => s.severity === "high").length} high-priority</b> improvements to
                make the biggest jump.
              </>
            )}
          </p>
          <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
            <button className="btn-career" style={{ padding: "10px 18px", fontSize: 13 }} onClick={() => onTabChange("improve")}>
              Improvement Tips
            </button>
            {mode === "demo" ? (
              <button className="btn-soft" style={{ padding: "10px 18px", fontSize: 13 }} onClick={() => router.push("/career/demo")}>
                Refresh Demo
              </button>
            ) : (
              <button className="btn-soft" style={{ padding: "10px 18px", fontSize: 13 }} onClick={() => onTabChange("history")}>
                View History
              </button>
            )}
          </div>
        </Card>

        <Card>
          <SectionHeader
            title="Top Recommendations"
            action={
              <button onClick={() => onTabChange("improve")} className="link-btn" style={{ color: "var(--career-1)" }}>
                See all →
              </button>
            }
          />
          <div style={{ display: "grid", gap: 10 }}>
            {analysis.suggestions.slice(0, 3).map((s) => (
              <div key={s.id} style={{
                padding: "10px 14px", borderRadius: 14,
                background: "var(--pearl)", boxShadow: "var(--inset)",
              }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: "var(--ink)", marginBottom: 2 }}>{s.title}</div>
                <div style={{ fontSize: 12, color: "var(--mute)" }}>{s.detail}</div>
              </div>
            ))}
            {analysis.suggestions.length === 0 && (
              <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>No suggestions right now — great work!</p>
            )}
          </div>
        </Card>
      </div>

      <style>{`
        @media (max-width: 980px) {
          .cgrid4 { grid-template-columns: repeat(2, 1fr) !important; }
          .cgrid2 { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 560px) {
          .cgrid4 { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
