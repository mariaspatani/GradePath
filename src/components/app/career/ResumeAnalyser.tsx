"use client";

import { useCallback, useRef, useState } from "react";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import RingChart from "@/components/ui/RingChart";
import EmptyState from "@/components/ui/EmptyState";
import { useAppMode } from "@/lib/context/AppModeContext";
import { useCareer } from "@/lib/context/CareerContext";
import { DEMO_RESUME_TEXT } from "@/lib/careerDemoData";
import {
  extractResumeText,
  validateResumeFile,
  formatBytes,
  RESUME_ACCEPT,
  MAX_RESUME_BYTES,
  ResumeExtractError,
  type ExtractedResume,
  type ResumeFileKind,
} from "@/lib/resumeExtract";
import { ENGINE_LABEL } from "@/lib/careerAnalysis";

type Stage = "idle" | "reading" | "analysing" | "done" | "error";
type Notice = { tone: "success" | "error" | "warning"; text: string };

const STAGE_LABEL: Record<Stage, string> = {
  idle: "",
  reading: "Reading file…",
  analysing: "Analysing resume…",
  done: "Analysis complete",
  error: "Something went wrong",
};

const gradeColor = (grade: string) => {
  switch (grade) {
    case "Excellent":
      return "#059669";
    case "Strong":
      return "#0D9488";
    case "Good":
      return "#2563EB";
    case "Fair":
      return "#D97706";
    default:
      return "#DC2626";
  }
};

const severityColor = (s: string) =>
  s === "high" ? "#DC2626" : s === "medium" ? "#D97706" : "#7FAF96";

const SKILL_GROUP: { key: "technical" | "tool" | "soft"; label: string }[] = [
  { key: "technical", label: "Technical" },
  { key: "tool", label: "Tools & Platforms" },
  { key: "soft", label: "Soft Skills" },
];

/** Yield to the browser so staged progress actually paints between steps. */
const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

export default function ResumeAnalyser() {
  const { mode } = useAppMode();
  const { analysis, runAnalysis, runRealAnalysis } = useCareer();

  const [file, setFile] = useState<File | null>(null);
  const [fileKind, setFileKind] = useState<ResumeFileKind | null>(null);
  const [targetRole, setTargetRole] = useState("");
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [dragging, setDragging] = useState(false);
  const [showPaste, setShowPaste] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const busy = stage === "reading" || stage === "analysing";

  const reset = () => {
    setStage("idle");
    setProgress(0);
  };

  const pickFile = useCallback((candidate: File | undefined) => {
    if (!candidate) return;
    setNotice(null);
    reset();
    try {
      const kind = validateResumeFile(candidate);
      setFile(candidate);
      setFileKind(kind);
    } catch (err) {
      setFile(null);
      setFileKind(null);
      const message =
        err instanceof ResumeExtractError
          ? err.message
          : "That file couldn't be used. Please try another PDF or .txt file.";
      setNotice({ tone: "error", text: message });
      setStage("error");
    }
  }, []);

  const removeFile = () => {
    setFile(null);
    setFileKind(null);
    setNotice(null);
    reset();
    if (inputRef.current) inputRef.current.value = "";
  };

  const analyseFile = async () => {
    if (!file) return;
    setNotice(null);
    setStage("reading");
    setProgress(10);

    let extracted: ExtractedResume | null = null;
    try {
      extracted = await extractResumeText(file);
    } catch (err) {
      if (mode === "demo") {
        const message =
          err instanceof ResumeExtractError
            ? err.message
            : "We couldn't read that file. Please try again or use a different file.";
        setNotice({ tone: "error", text: message });
        setStage("error");
        return;
      }
      // In Real Mode, if client-side extraction fails on a PDF/DOCX, let the
      // server attempt extraction / Gemini OCR before failing.
      extracted = null;
    }

    setProgress(55);
    await nextFrame();

    // In Demo Mode, scanned PDFs cannot be OCR'd client-side
    if (mode === "demo" && extracted?.likelyScanned && extracted.wordCount < 15) {
      setNotice({ tone: "warning", text: extracted.warning ?? "No readable text found in this PDF." });
      reset();
      return;
    }

    setStage("analysing");
    setProgress(75);
    await nextFrame();

    if (mode === "demo" && extracted) {
      runAnalysis(extracted.text, extracted.fileName, { pageCount: extracted.pageCount });
      setProgress(100);
      setStage("done");
      const kindLabel = extracted.kind === "pdf" ? "PDF" : extracted.kind === "docx" ? "DOCX" : "text file";
      const pages =
        extracted.pageCount && extracted.pageCount > 1 ? ` across ${extracted.pageCount} pages` : "";
      setNotice({
        tone: "success",
        text: `Analysed ${extracted.fileName} (${kindLabel}${pages}) — ${extracted.wordCount} words of real resume text.`,
      });
      if (extracted.warning) {
        setNotice({ tone: "warning", text: extracted.warning });
      }
      return;
    }

    // Real Mode: upload to private Storage + AI analysis via Gemini / Groq
    const fd = new FormData();
    fd.append("file", file);
    fd.append("resumeName", file.name);
    if (extracted && !extracted.likelyScanned && extracted.text) {
      fd.append("resumeText", extracted.text);
    }
    if (extracted?.pageCount) {
      fd.append("pageCount", String(extracted.pageCount));
    }
    if (targetRole.trim()) {
      fd.append("targetRole", targetRole.trim());
    }

    const res = await runRealAnalysis(fd);
    if (!res.success) {
      setStage("error");
      setProgress(0);
      setNotice({ tone: "error", text: res.error });
      return;
    }

    setProgress(100);
    setStage("done");
    const engineLabel = res.analysis.engine === "gemini" ? "Gemini AI" : "Groq AI";
    setNotice({
      tone: "success",
      text: `Analysed & saved ${res.resumeName} via ${engineLabel} (${res.analysis.wordCount} words).`,
    });
  };

  const analysePasted = async () => {
    const text = pasteText.trim();
    if (!text) return;
    setNotice(null);
    setStage("analysing");
    setProgress(35);
    await nextFrame();

    if (mode === "demo") {
      setProgress(85);
      await nextFrame();
      runAnalysis(text, "Pasted resume text", { pageCount: null });
      setProgress(100);
      setStage("done");
      setNotice({
        tone: "success",
        text: `Analysed ${text.split(/\s+/).length} words of pasted resume text.`,
      });
      return;
    }

    const fd = new FormData();
    fd.append("resumeText", text);
    fd.append("resumeName", "Pasted_Resume.txt");
    if (targetRole.trim()) {
      fd.append("targetRole", targetRole.trim());
    }
    const res = await runRealAnalysis(fd);
    if (!res.success) {
      setStage("error");
      setProgress(0);
      setNotice({ tone: "error", text: res.error });
      return;
    }
    setProgress(100);
    setStage("done");
    const engineLabel = res.analysis.engine === "gemini" ? "Gemini AI" : "Groq AI";
    setNotice({
      tone: "success",
      text: `Analysed & saved pasted resume via ${engineLabel} (${res.analysis.wordCount} words).`,
    });
  };

  const loadSample = () => {
    setShowPaste(true);
    setPasteText(DEMO_RESUME_TEXT);
    removeFile();
  };

  /* ── Results derived from the live analysis ── */
  const matched = analysis ? analysis.skills.filter((s) => s.inResume) : [];
  const presentSections = analysis ? analysis.sections.filter((s) => s.present) : [];
  const contacts: { label: string; value: string | null }[] = analysis
    ? [
        { label: "Email", value: analysis.contact.email },
        { label: "Phone", value: analysis.contact.phone },
        { label: "LinkedIn", value: analysis.contact.linkedin },
        { label: "GitHub", value: analysis.contact.github },
        { label: "Website", value: analysis.contact.website },
      ]
    : [];
  const gColor = gradeColor(analysis?.grade ?? "Fair");

  return (
    <div className="ra-grid">
      {/* ══ Left: input ══════════════════════════════════════════════════ */}
      <div style={{ display: "grid", gap: 18, alignContent: "start" }}>
        <Card>
          <SectionHeader
            title="Upload your resume"
            sub={
              mode === "demo"
                ? "Upload a PDF, DOCX, or plain-text (.txt) file — analysed on your device."
                : "Upload a PDF, DOCX, or plain-text (.txt) file — stored securely and analysed with AI."
            }
          />

          {/* Engine badge */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "6px 12px",
              borderRadius: 99,
              background: "rgba(13,148,136,.09)",
              border: "1px solid rgba(13,148,136,.22)",
              color: "var(--career-1)",
              fontSize: 11.5,
              fontWeight: 700,
              marginBottom: 16,
            }}
          >
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--career-1)" }} />
            {mode === "demo"
              ? ENGINE_LABEL
              : "AI-Powered Analysis · Gemini Primary + Groq Fallback"}
          </div>

          {mode === "real" && (
            <div style={{ marginBottom: 14 }}>
              <label htmlFor="target-role" style={{ fontSize: 12, fontWeight: 700, color: "var(--mute)", display: "block", marginBottom: 6 }}>
                Target Role (optional)
              </label>
              <input
                id="target-role"
                className="field"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Full-Stack Developer, Data Analyst, Embedded Engineer"
                disabled={busy}
              />
            </div>
          )}

          {/* Dropzone / selected file */}
          {!file ? (
            <div
              className={`ra-drop${dragging ? " ra-drop--over" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                pickFile(e.dataTransfer.files?.[0]);
              }}
              onClick={() => !busy && inputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
              }}
              aria-label="Upload a PDF or text resume"
            >
              <div className="ra-drop-icon">
                <svg viewBox="0 0 24 24" width={26} height={26} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" />
                  <path d="M4 16v2.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V16" />
                </svg>
              </div>
              <div style={{ fontWeight: 700, fontSize: 15, color: "var(--ink)" }}>
                Drop your resume here
              </div>
              <div style={{ fontSize: 12.5, color: "var(--mute)", marginTop: 4 }}>
                or <span style={{ color: "var(--career-1)", fontWeight: 700 }}>browse</span> — PDF, DOCX, or TXT, up to {formatBytes(MAX_RESUME_BYTES)}
              </div>
            </div>
          ) : (
            <div className="ra-chip">
              <span className="ra-chip-icon">{(fileKind ?? "file").toUpperCase()}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: "var(--ink)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {file.name}
                </div>
                <div style={{ fontSize: 12, color: "var(--mute)", marginTop: 2 }}>
                  {formatBytes(file.size)} · {(fileKind ?? "file").toUpperCase()}
                </div>
              </div>
              <button className="ra-chip-btn" onClick={() => inputRef.current?.click()} disabled={busy}>
                Replace
              </button>
              <button className="ra-chip-btn ra-chip-btn--ghost" onClick={removeFile} disabled={busy} aria-label="Remove file">
                ✕
              </button>
            </div>
          )}

          <input
            ref={inputRef}
            type="file"
            accept={RESUME_ACCEPT}
            style={{ display: "none" }}
            onChange={(e) => pickFile(e.target.files?.[0])}
          />

          {/* Progress */}
          {busy && (
            <div style={{ marginTop: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 600, color: "var(--mute)", marginBottom: 6 }}>
                <span>{STAGE_LABEL[stage]}</span>
                <span>{progress}%</span>
              </div>
              <div className="ra-bar">
                <div className="ra-bar-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {/* Notices */}
          {notice && !busy && (
            <div className={`ra-msg ra-msg--${notice.tone}`} role="status">
              {notice.text}
            </div>
          )}

          {/* Actions */}
          <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
            <button
              className="btn-career"
              style={{ padding: "12px 26px", fontSize: 14, opacity: busy || !file ? 0.6 : 1 }}
              onClick={analyseFile}
              disabled={busy || !file}
            >
              {busy ? "Working…" : "Analyse resume"}
            </button>
            <button className="btn-soft" style={{ padding: "12px 20px", fontSize: 13.5 }} onClick={() => setShowPaste((v) => !v)} disabled={busy}>
              {showPaste ? "Hide paste box" : "Paste text instead"}
            </button>
            {mode === "demo" && (
              <button className="link-btn" style={{ alignSelf: "center" }} onClick={loadSample} disabled={busy}>
                Load sample resume
              </button>
            )}
          </div>

          {/* Optional paste fallback (e.g. for scanned PDFs) */}
          {showPaste && (
            <div style={{ marginTop: 16 }}>
              <label style={{ fontSize: 12.5, fontWeight: 700, color: "var(--mute)", display: "block", marginBottom: 6 }}>
                Resume text
              </label>
              <textarea
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                rows={8}
                placeholder="Paste the full text of your resume here…"
                className="field"
                style={{ resize: "vertical", fontFamily: "inherit", lineHeight: 1.6 }}
              />
              <button
                className="btn-career"
                style={{ padding: "11px 22px", fontSize: 13.5, marginTop: 10, opacity: busy || !pasteText.trim() ? 0.6 : 1 }}
                onClick={analysePasted}
                disabled={busy || !pasteText.trim()}
              >
                Analyse pasted text
              </button>
            </div>
          )}
        </Card>
      </div>

      {/* ══ Right: results dashboard ═════════════════════════════════════ */}
      <div style={{ display: "grid", gap: 18, alignContent: "start" }}>
        {!analysis ? (
          <Card>
            <EmptyState
              title="Ready to analyse your resume"
              message="Upload a PDF, DOCX, or TXT resume on the left (or paste your resume text) to get your AI score, extracted sections, skill gaps, and actionable suggestions."
            />
          </Card>
        ) : (
          <>
        <Card>
          <SectionHeader
            title="Resume score"
            sub={
              analysis.engine === "rule-based"
                ? "Based on section completeness and content quality"
                : `Analysed by ${analysis.engine === "gemini" ? "Google Gemini" : "Groq"}${analysis.model ? ` (${analysis.model})` : ""}`
            }
          />
          <div style={{ display: "flex", gap: 22, alignItems: "center", flexWrap: "wrap" }}>
            <RingChart
              progress={analysis.score / 100}
              color1="#34D399"
              color2={gColor}
              centerLabel={`${analysis.score}`}
              centerSub="/ 100"
              size={150}
            />
            <div style={{ flex: 1, minWidth: 200 }}>
              <span
                style={{
                  display: "inline-block",
                  padding: "5px 14px",
                  borderRadius: 99,
                  fontSize: 13,
                  fontWeight: 800,
                  color: gColor,
                  background: `${gColor}1a`,
                  border: `1px solid ${gColor}33`,
                }}
              >
                {analysis.grade}
              </span>
              <div style={{ fontSize: 13, color: "var(--mute)", marginTop: 10, lineHeight: 1.7 }}>
                <b style={{ color: "var(--ink)" }}>{presentSections.length}</b>/{analysis.sections.length} sections ·{" "}
                <b style={{ color: "var(--ink)" }}>{matched.length}</b> skills detected
              </div>
              <div style={{ display: "flex", gap: 14, marginTop: 12, flexWrap: "wrap", fontSize: 12, color: "var(--mute)" }}>
                <span><b style={{ color: "var(--ink)" }}>{analysis.stats.wordCount}</b> words</span>
                {analysis.stats.pageCount ? <span><b style={{ color: "var(--ink)" }}>{analysis.stats.pageCount}</b> pages</span> : null}
                <span><b style={{ color: "var(--ink)" }}>{analysis.stats.quantifiedCount}</b> metrics</span>
                <span><b style={{ color: "var(--ink)" }}>{analysis.stats.actionVerbCount}</b> action verbs</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Contact detection + summary */}
        <Card>
          <SectionHeader title="Contact & summary" sub="What we could detect in the resume text" />
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
            {contacts.map((c) => (
              <span
                key={c.label}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 7,
                  padding: "6px 12px",
                  borderRadius: 99,
                  fontSize: 12,
                  fontWeight: 600,
                  background: c.value ? "rgba(13,148,136,.1)" : "rgba(107,96,128,.08)",
                  border: `1px solid ${c.value ? "rgba(13,148,136,.22)" : "rgba(107,96,128,.18)"}`,
                  color: c.value ? "var(--career-1)" : "var(--mute)",
                }}
                title={c.value ?? `${c.label} not found`}
              >
                <span>{c.value ? "✓" : "–"}</span>
                {c.label}
              </span>
            ))}
          </div>
          <div
            style={{
              padding: "12px 14px",
              borderRadius: 14,
              background: "var(--pearl)",
              border: "1px solid var(--lav)",
              fontSize: 13,
              color: analysis.summary.present ? "var(--ink)" : "var(--mute)",
              lineHeight: 1.65,
            }}
          >
            {analysis.summary.present && analysis.summary.text ? (
              <>
                <b style={{ color: "var(--career-1)" }}>Summary detected:</b> {analysis.summary.text}
              </>
            ) : (
              "No professional summary detected — add a 2–3 line intro at the top of your resume."
            )}
          </div>
        </Card>

        {/* Section completeness */}
        <Card>
          <SectionHeader title="Section completeness" sub={`${presentSections.length} of ${analysis.sections.length} sections found`} />
          <div style={{ display: "grid", gap: 12 }}>
            {analysis.sections.map((s) => (
              <div key={s.id}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 600, color: "var(--ink)", marginBottom: 5 }}>
                  <span>{s.label}</span>
                  <span style={{ color: s.present ? "var(--career-1)" : "#D97706", fontWeight: 700 }}>
                    {s.present ? "Found" : "Missing"}
                  </span>
                </div>
                <div className="ra-track">
                  <div
                    className="ra-track-fill"
                    style={{
                      width: s.present ? "100%" : "12%",
                      background: s.present
                        ? "linear-gradient(90deg,var(--career-3),var(--career-1))"
                        : "rgba(217,119,6,.35)",
                    }}
                  />
                </div>
                {!s.present && (
                  <div style={{ fontSize: 11.5, color: "var(--mute)", marginTop: 4 }}>{s.hint}</div>
                )}
              </div>
            ))}
          </div>
        </Card>

        {/* Skills breakdown */}
        <Card>
          <SectionHeader title="Skills breakdown" sub={`${matched.length} recognised skills across your resume`} />
          {matched.length === 0 ? (
            <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>No recognised skills found. Add a dedicated Skills section.</p>
          ) : (
            <div style={{ display: "grid", gap: 16 }}>
              {SKILL_GROUP.map((group) => {
                const items = matched.filter((s) => s.category === group.key);
                if (items.length === 0) return null;
                return (
                  <div key={group.key}>
                    <div style={{ fontSize: 11.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: ".06em", color: "var(--mute)", marginBottom: 8 }}>
                      {group.label} · {items.length}
                    </div>
                    <div style={{ display: "grid", gap: 8 }}>
                      {items.map((s) => (
                        <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ width: 118, fontSize: 12.5, fontWeight: 600, color: "var(--ink)", flexShrink: 0 }}>{s.name}</span>
                          <div className="ra-track" style={{ flex: 1 }}>
                            <div
                              className="ra-track-fill"
                              style={{ width: `${s.level}%`, background: "linear-gradient(90deg,var(--career-3),var(--career-1))" }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {analysis.keywords.length > 0 && (
            <div style={{ marginTop: 18 }}>
              <div style={{ fontSize: 11.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: ".06em", color: "var(--mute)", marginBottom: 8 }}>
                Important keywords
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {analysis.keywords.map((k) => (
                  <span
                    key={k}
                    style={{
                      padding: "4px 10px",
                      borderRadius: 99,
                      fontSize: 11.5,
                      fontWeight: 600,
                      background: "rgba(13,148,136,.09)",
                      border: "1px solid rgba(13,148,136,.2)",
                      color: "var(--career-1)",
                    }}
                  >
                    {k}
                  </span>
                ))}
              </div>
            </div>
          )}
        </Card>

        {/* Strengths & weaknesses */}
        <div className="ra-two">
          <Card topBorderColor="var(--career-3)">
            <SectionHeader title="Strengths" sub="What's working well" />
            {analysis.strengths.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>No standout strengths detected yet.</p>
            ) : (
              <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 9 }}>
                {analysis.strengths.map((s) => (
                  <li key={s} style={{ display: "flex", gap: 9, fontSize: 13, color: "var(--ink)", lineHeight: 1.55 }}>
                    <span style={{ color: "var(--career-2)", fontWeight: 800 }}>＋</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card topBorderColor="#E3B25C">
            <SectionHeader title="Areas to improve" sub="Gaps we found" />
            {analysis.weaknesses.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>No major gaps detected.</p>
            ) : (
              <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 9 }}>
                {analysis.weaknesses.map((w) => (
                  <li key={w} style={{ display: "flex", gap: 9, fontSize: 13, color: "var(--ink)", lineHeight: 1.55 }}>
                    <span style={{ color: "#D97706", fontWeight: 800 }}>!</span>
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* Suggestions */}
        <Card>
          <SectionHeader title="Actionable suggestions" sub={`${analysis.suggestions.length} improvements, prioritised`} />
          {analysis.suggestions.length === 0 ? (
            <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>Nothing to fix — your resume looks well-rounded.</p>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {analysis.suggestions.map((s) => (
                <div
                  key={s.id}
                  style={{
                    display: "flex",
                    gap: 12,
                    padding: "13px 14px",
                    borderRadius: 14,
                    background: "var(--pearl)",
                    border: "1px solid var(--lav)",
                  }}
                >
                  <span
                    style={{
                      flexShrink: 0,
                      alignSelf: "flex-start",
                      fontSize: 10.5,
                      fontWeight: 800,
                      textTransform: "uppercase",
                      letterSpacing: ".04em",
                      color: "#fff",
                      background: severityColor(s.severity),
                      padding: "3px 8px",
                      borderRadius: 7,
                    }}
                  >
                    {s.severity}
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--ink)" }}>{s.title}</div>
                    <div style={{ fontSize: 12.5, color: "var(--mute)", marginTop: 3, lineHeight: 1.6 }}>{s.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Extracted Education, Experience, Projects, Certifications (AI mode) */}
        {(Boolean(analysis.education?.length) ||
          Boolean(analysis.experience?.length) ||
          Boolean(analysis.projects?.length) ||
          Boolean(analysis.certifications?.length)) && (
          <Card>
            <SectionHeader title="Extracted Resume Details" sub="Education, experience, projects &amp; certifications" />
            <div style={{ display: "grid", gap: 14 }}>
              {[
                { label: "Education", items: analysis.education ?? [] },
                { label: "Work Experience", items: analysis.experience ?? [] },
                { label: "Projects", items: analysis.projects ?? [] },
                { label: "Certifications", items: analysis.certifications ?? [] },
              ]
                .filter((g) => g.items.length > 0)
                .map((g) => (
                  <div key={g.label}>
                    <div style={{ fontSize: 11.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: ".06em", color: "var(--career-1)", marginBottom: 6 }}>
                      {g.label}
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 4, fontSize: 13, color: "var(--ink)", lineHeight: 1.55 }}>
                      {g.items.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
            </div>
          </Card>
        )}
          </>
        )}
      </div>

      <style>{`
        .ra-grid { display: grid; grid-template-columns: 1fr 1.15fr; gap: 18px; align-items: start; }
        .ra-two  { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }

        .ra-drop {
          border: 2px dashed rgba(13,148,136,.32);
          border-radius: 20px;
          padding: 30px 18px;
          text-align: center;
          cursor: pointer;
          background: linear-gradient(180deg, rgba(204,251,241,.42), rgba(204,251,241,.18));
          transition: border-color .18s ease, transform .18s ease, background .18s ease;
        }
        .ra-drop:hover, .ra-drop--over {
          border-color: var(--career-1);
          background: linear-gradient(180deg, rgba(204,251,241,.7), rgba(204,251,241,.35));
          transform: translateY(-2px);
        }
        .ra-drop-icon {
          width: 54px; height: 54px; border-radius: 16px; margin: 0 auto 12px;
          display: grid; place-items: center; color: var(--career-1);
          background: #fff; box-shadow: 0 8px 20px -6px rgba(13,148,136,.35);
        }

        .ra-chip {
          display: flex; align-items: center; gap: 12px;
          padding: 12px 14px; border-radius: 16px;
          background: #fff; border: 1px solid var(--lav);
          box-shadow: var(--inset);
        }
        .ra-chip-icon {
          width: 42px; height: 42px; border-radius: 11px; flex-shrink: 0;
          display: grid; place-items: center; font-size: 10.5px; font-weight: 800; letter-spacing: .04em;
          color: #fff; background: linear-gradient(160deg,#34D399,var(--career-1));
        }
        .ra-chip-btn {
          border: 1px solid var(--lav); background: #fff; color: var(--career-1);
          font-size: 12px; font-weight: 700; padding: 7px 12px; border-radius: 10px;
          transition: background .15s ease, transform .15s ease;
        }
        .ra-chip-btn:hover:not(:disabled) { background: var(--pearl); transform: translateY(-1px); }
        .ra-chip-btn:disabled { opacity: .5; cursor: not-allowed; }
        .ra-chip-btn--ghost { color: var(--mute); }

        .ra-bar { height: 9px; border-radius: 99px; background: var(--lav); overflow: hidden; box-shadow: var(--inset); }
        .ra-bar-fill {
          height: 100%; border-radius: 99px;
          background: linear-gradient(90deg,var(--career-3),var(--career-1));
          transition: width .35s ease;
        }
        .ra-track { height: 8px; border-radius: 6px; background: var(--lav); overflow: hidden; }
        .ra-track-fill { height: 100%; border-radius: 6px; transition: width .5s ease; }

        .ra-msg {
          margin-top: 14px; padding: 11px 14px; border-radius: 13px;
          font-size: 12.5px; font-weight: 600; line-height: 1.55;
          animation: fadeIn .25s ease both;
        }
        .ra-msg--success { background: rgba(13,148,136,.1); color: #0f766e; border: 1px solid rgba(13,148,136,.25); }
        .ra-msg--error   { background: rgba(220,38,38,.09); color: #b91c1c; border: 1px solid rgba(220,38,38,.25); }
        .ra-msg--warning { background: rgba(217,119,6,.1);  color: #b45309; border: 1px solid rgba(217,119,6,.28); }

        @media (max-width: 980px) {
          .ra-grid { grid-template-columns: 1fr; }
        }
        @media (max-width: 620px) {
          .ra-two { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}
