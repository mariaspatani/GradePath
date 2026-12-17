"use client";

import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import { useAppMode } from "@/lib/context/AppModeContext";

interface Req { title: string; detail: string; items: string[] }

const REQUIREMENTS: Req[] = [
  {
    title: "Database tables",
    detail: "The current Supabase schema has no career tables. Real-mode resume storage and analysis would need new tables (with RLS scoped to auth.uid()), for example:",
    items: [
      "resumes — id, profile_id, file_name, storage_path, created_at",
      "resume_analyses — id, resume_id, profile_id, score, sections (jsonb), skills (jsonb), created_at",
      "career_history — id, profile_id, resume_name, score, skills_found, top_skill, created_at",
    ],
  },
  {
    title: "Storage bucket",
    detail: "Resume files (PDF/DOCX) need a dedicated private Storage bucket with owner-scoped policies — the existing bucket is used for academic marksheets only.",
    items: ["New bucket, e.g. resumes, with {profile_id}/… path policies"],
  },
  {
    title: "Resume parsing service",
    detail: "Extracting sections and skills from PDF/DOCX requires a server-side parser or AI function. None is currently configured for this project, and no credentials are provided.",
    items: [
      "Supabase Edge Function (or server route) to parse uploaded files",
      "Optional AI/LLM service for semantic skill extraction",
    ],
  },
];

export default function CareerRealNotice() {
  const { user } = useAppMode();

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <Card topBorderColor="var(--career-1)">
        <SectionHeader
          title="Career Real Mode — setup required"
          sub={user ? `Signed in as ${user.display_name ?? user.email}` : "Signed in"}
        />
        <p style={{ margin: 0, fontSize: 14, color: "var(--mute)", lineHeight: 1.7 }}>
          The Career module is fully functional in <b>Demo Mode</b>. To store and analyse your real
          resume, the backend needs the following additions. Nothing below has been applied — this is
          a requirements report so you can decide how to proceed.
        </p>
      </Card>

      {REQUIREMENTS.map((r) => (
        <Card key={r.title}>
          <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
            <span style={{ fontSize: 20, lineHeight: 1.2 }}>🧩</span>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16, color: "var(--ink)", marginBottom: 4 }}>{r.title}</div>
              <p style={{ margin: "0 0 10px", fontSize: 14, color: "var(--mute)", lineHeight: 1.6 }}>{r.detail}</p>
              <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 5 }}>
                {r.items.map((it) => (
                  <li key={it} style={{ fontSize: 13, color: "var(--ink)" }}>{it}</li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      ))}

      <Card>
        <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>
          Until these are added, use <b>Career → Demo</b> to explore the full experience. No demo data
          is shown as real data here.
        </p>
      </Card>
    </div>
  );
}
