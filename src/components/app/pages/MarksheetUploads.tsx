"use client";

/**
 * src/components/app/pages/MarksheetUploads.tsx
 *
 * Marksheet upload section for the Previous Results page.
 *
 * Responsibilities:
 *  - Upload form: semester selector + file input → calls uploadMarksheet
 *  - Upload list: fetches the student's own uploads from Supabase using
 *    the browser client (RLS SELECT policy ensures only own rows are visible)
 *  - Cancel button: calls cancelUpload for pending uploads only
 *  - Refreshes the list after upload or cancellation
 *
 * Security:
 *  - uploadMarksheet and cancelUpload are Server Actions; identity always
 *    comes from the session cookie, never from this component
 *  - The browser Supabase client uses the publishable (anon) key; RLS
 *    enforces ownership — no admin credentials are used here
 *  - Admin client and SUPABASE_SECRET_KEY are never imported here
 */

import { useState, useEffect, useTransition, useCallback, useRef } from "react";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import { createClient } from "@/utils/supabase/client";
import { uploadMarksheet, cancelUpload } from "@/lib/actions/uploadActions";
import type { Upload, UploadStatus } from "@/lib/database.types";

// ─── Status display helpers ───────────────────────────────────────────────────

const STATUS_LABEL: Record<UploadStatus, string> = {
  pending:      "Pending",
  processing:   "Processing",
  needs_review: "Needs review",
  verified:     "Verified",
  failed:       "Failed",
  archived:     "Archived",
};

const STATUS_STYLE: Record<UploadStatus, React.CSSProperties> = {
  pending:      { background: "#fbebc8", color: "#8a6118", border: "1px dashed #e3b25c" },
  processing:   { background: "var(--lav)", color: "var(--violet)" },
  needs_review: { background: "#fef3c7", color: "#92400e" },
  verified:     { background: "#dcefe5", color: "#3d7a5b" },
  failed:       { background: "#fde8e8", color: "#c0392b" },
  archived:     { background: "var(--pearl)", color: "var(--mute)" },
};

function StatusBadge({ status }: { status: UploadStatus }) {
  return (
    <span style={{
      display: "inline-block",
      padding: "3px 10px",
      borderRadius: 99,
      fontSize: 11,
      fontWeight: 600,
      ...STATUS_STYLE[status],
    }}>
      {STATUS_LABEL[status]}
    </span>
  );
}

// ─── File icon by MIME ────────────────────────────────────────────────────────

function FileIcon({ mime }: { mime: string | null }) {
  const isPdf = mime === "application/pdf";
  return (
    <div style={{
      width: 36, height: 36, borderRadius: 10,
      background: isPdf ? "#fde8e8" : "var(--lav)",
      display: "grid", placeItems: "center", flexShrink: 0,
    }}>
      <svg viewBox="0 0 24 24" width={18} height={18} fill="none"
        stroke={isPdf ? "#c0392b" : "var(--violet)"}
        strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        {isPdf
          ? <><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></>
          : <><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></>
        }
      </svg>
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatBytes(bytes: number | null): string {
  if (bytes === null) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function MarksheetUploads() {
  // ── State ──────────────────────────────────────────────────────────────────
  const [uploads, setUploads]       = useState<Upload[]>([]);
  const [loading, setLoading]       = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [semester, setSemester]     = useState<string>("5");
  const [uploadMsg, setUploadMsg]   = useState<{ ok: boolean; text: string } | null>(null);
  const [cancelMsg, setCancelMsg]   = useState<Record<string, { ok: boolean; text: string }>>({});
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Fetch uploads (browser client — RLS ensures only own rows) ─────────────
  const fetchUploads = useCallback(async () => {
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("uploads")
        .select("id, profile_id, storage_path, original_name, mime_type, file_size_bytes, status, semester_number, error_message, created_at, updated_at")
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) {
        // Not authenticated → no session cookie → empty result or auth error
        if (error.code === "PGRST301" || error.message.includes("JWT")) {
          setUploads([]);
          setFetchError("Sign in to view your uploaded marksheets.");
        } else {
          setFetchError(`Could not load uploads: ${error.message}`);
        }
      } else {
        setUploads((data as Upload[]) ?? []);
        setFetchError(null);
      }
    } catch {
      setFetchError("Could not load uploads. Check your connection.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Defer the initial fetch to a microtask so it does not cascade renders
    // synchronously from the effect body (react-hooks/set-state-in-effect).
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) void fetchUploads();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchUploads]);

  // ── Upload handler ──────────────────────────────────────────────────────────
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    // Reset input so the same file can be re-selected after a failure
    e.target.value = "";

    setUploadMsg(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("semesterNumber", semester);
      const result = await uploadMarksheet(fd);
      if (result.success) {
        setUploadMsg({ ok: true, text: `Marksheet uploaded successfully for Semester ${semester}.` });
        await fetchUploads();
      } else {
        setUploadMsg({ ok: false, text: result.error });
      }
    });
  }

  // ── Cancel handler ──────────────────────────────────────────────────────────
  function handleCancel(uploadId: string) {
    setCancelMsg(prev => ({ ...prev, [uploadId]: { ok: false, text: "Cancelling…" } }));
    startTransition(async () => {
      const result = await cancelUpload(uploadId);
      if (result.success) {
        setCancelMsg(prev => ({ ...prev, [uploadId]: { ok: true, text: "Cancelled." } }));
        await fetchUploads();
      } else {
        setCancelMsg(prev => ({ ...prev, [uploadId]: { ok: false, text: result.error } }));
      }
    });
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <Card>
      <SectionHeader
        title="Marksheet Uploads"
        sub="Upload official university marksheets for OCR extraction and verification."
      />

      {/* ── Upload form ── */}
      <div style={{
        background: "var(--pearl)",
        borderRadius: 18,
        padding: "18px 20px",
        marginBottom: 20,
        boxShadow: "var(--inset)",
      }}>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
          {/* Semester selector */}
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--mute)", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".04em" }}>
              Semester
            </label>
            <select
              value={semester}
              onChange={e => setSemester(e.target.value)}
              disabled={isPending}
              style={{
                padding: "8px 12px",
                borderRadius: 12,
                border: "1.5px solid var(--lav)",
                background: "#fff",
                fontSize: 13,
                fontWeight: 600,
                color: "var(--ink)",
                cursor: "pointer",
                boxShadow: "var(--raise)",
                outline: "none",
              }}
            >
              {Array.from({ length: 8 }, (_, i) => i + 1).map(n => (
                <option key={n} value={n}>Semester {n}</option>
              ))}
            </select>
          </div>

          {/* File input (hidden — triggered by button) */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            style={{ display: "none" }}
            onChange={handleFileChange}
            disabled={isPending}
          />

          {/* Upload button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isPending}
            style={{
              padding: "10px 20px",
              borderRadius: 14,
              background: isPending
                ? "var(--lav)"
                : "linear-gradient(180deg,#8d94f0,var(--violet))",
              color: isPending ? "var(--mute)" : "#fff",
              border: 0,
              cursor: isPending ? "not-allowed" : "pointer",
              fontWeight: 600,
              fontSize: 14,
              boxShadow: isPending ? "none" : "0 1px 0 rgba(255,255,255,.5) inset,0 6px 0 #43367a,0 14px 22px rgba(91,75,154,.35)",
              transition: "all .15s",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            {isPending ? (
              <>
                <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
                  style={{ animation: "spin 1s linear infinite" }}>
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                </svg>
                Uploading…
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
                </svg>
                Upload marksheet
              </>
            )}
          </button>

          <div style={{ fontSize: 12, color: "var(--mute)", alignSelf: "center" }}>
            PDF, JPEG, PNG or WebP · max 10 MB
          </div>
        </div>

        {/* Upload result message */}
        {uploadMsg && (
          <div style={{
            marginTop: 12,
            padding: "10px 14px",
            borderRadius: 12,
            fontSize: 13,
            fontWeight: 600,
            background: uploadMsg.ok ? "#dcefe5" : "#fde8e8",
            color: uploadMsg.ok ? "#3d7a5b" : "#c0392b",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}>
            {uploadMsg.ok ? "✓" : "✕"} {uploadMsg.text}
          </div>
        )}
      </div>

      {/* ── Uploads list ── */}
      {loading ? (
        <div style={{ padding: "20px 0", textAlign: "center", color: "var(--mute)", fontSize: 13 }}>
          Loading uploads…
        </div>
      ) : fetchError ? (
        <div style={{ padding: "14px 16px", borderRadius: 14, background: "#fef3c7", color: "#92400e", fontSize: 13 }}>
          {fetchError}
        </div>
      ) : uploads.length === 0 ? (
        <div style={{
          padding: "24px 0",
          textAlign: "center",
          color: "var(--mute)",
          fontSize: 13,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
        }}>
          <svg viewBox="0 0 24 24" width={40} height={40} fill="none" stroke="var(--lav)" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/>
            <line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/>
          </svg>
          <span>No marksheets uploaded yet.</span>
          <span style={{ fontSize: 12 }}>Upload a marksheet above to get started.</span>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {uploads.map(u => {
            const msg = cancelMsg[u.id];
            return (
              <div key={u.id} style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "12px 16px",
                borderRadius: 16,
                background: "var(--pearl)",
                boxShadow: "var(--inset)",
                flexWrap: "wrap",
              }}>
                {/* File icon */}
                <FileIcon mime={u.mime_type} />

                {/* File info */}
                <div style={{ flex: 1, minWidth: 160 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: "var(--ink)", marginBottom: 2 }}>
                    {u.original_name ?? "Uploaded file"}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--mute)", display: "flex", gap: 10, flexWrap: "wrap" }}>
                    {u.semester_number && <span>Semester {u.semester_number}</span>}
                    <span>{formatBytes(u.file_size_bytes)}</span>
                    <span>{formatDate(u.created_at)}</span>
                  </div>
                </div>

                {/* Status */}
                <StatusBadge status={u.status} />

                {/* Cancel button — only for pending */}
                {u.status === "pending" && (
                  <button
                    onClick={() => handleCancel(u.id)}
                    disabled={isPending}
                    style={{
                      padding: "5px 12px",
                      borderRadius: 10,
                      background: "rgba(192,57,43,.08)",
                      color: "#c0392b",
                      border: "1px solid rgba(192,57,43,.25)",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: isPending ? "not-allowed" : "pointer",
                      transition: "all .15s",
                    }}
                  >
                    Cancel
                  </button>
                )}

                {/* Per-row cancel message */}
                {msg && (
                  <div style={{
                    width: "100%",
                    marginTop: 4,
                    fontSize: 12,
                    fontWeight: 600,
                    color: msg.ok ? "#3d7a5b" : "#c0392b",
                  }}>
                    {msg.ok ? "✓" : "✕"} {msg.text}
                  </div>
                )}

                {/* Error message from server (failed uploads) */}
                {u.error_message && (
                  <div style={{
                    width: "100%",
                    marginTop: 4,
                    fontSize: 11,
                    color: "#c0392b",
                    background: "#fde8e8",
                    borderRadius: 8,
                    padding: "4px 10px",
                  }}>
                    {u.error_message}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Spinner keyframe */}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      <p style={{ fontSize: 12, color: "var(--mute)", marginTop: 16 }}>
        Uploaded marksheets are stored privately. OCR extraction will be available in a future update.
      </p>
    </Card>
  );
}
