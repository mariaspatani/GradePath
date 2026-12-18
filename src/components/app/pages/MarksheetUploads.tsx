"use client";

/**
 * src/components/app/pages/MarksheetUploads.tsx
 *
 * Marksheet upload section for the Previous Results page.
 *
 * Responsibilities:
 *  - Upload form: drag & drop or browse, client-side validation, a selected
 *    file chip (name + size) with remove/replace, a semester selector and an
 *    explicit "Upload marksheet" button → calls the uploadMarksheet action.
 *  - Upload list: reads the student's own uploads from Supabase using the
 *    browser client (RLS SELECT policy ensures only own rows are visible).
 *  - Cancel button: calls cancelUpload for pending uploads only.
 *  - Refreshes the list after upload or cancellation.
 *
 * Uploading a marksheet stores the original file and records its status. It is
 * NOT result extraction — no SGPA/CGPA/marks are ever invented here. Until OCR
 * is configured, uploads remain "Uploaded · awaiting review".
 *
 * Security:
 *  - uploadMarksheet and cancelUpload are Server Actions; identity always
 *    comes from the session cookie, never from this component.
 *  - The browser Supabase client uses the publishable (anon) key; RLS
 *    enforces ownership — no admin credentials are used here.
 *  - Admin client and SUPABASE_SECRET_KEY are never imported here.
 *
 * Demo mode uses clearly-labelled sample rows and never uploads anything.
 */

import { useState, useEffect, useCallback, useRef } from "react";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import DemoBadge from "@/components/ui/DemoBadge";
import { createClient } from "@/utils/supabase/client";
import { uploadMarksheet, cancelUpload } from "@/lib/actions/uploadActions";
import {
  extractMarksheetAction,
  confirmMarksheetResultsAction,
  type ExtractedMarksheetCourse,
  type ExtractedMarksheetData,
} from "@/lib/actions/marksheetActions";
import { useAppMode } from "@/lib/context/AppModeContext";
import { useAcademicData } from "@/lib/context/AcademicDataContext";
import type { ResultStatus, Upload, UploadStatus } from "@/lib/database.types";

// ─── Upload rules (mirror the server-side validation) ─────────────────────────

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp";
const ALLOWED_MIME: ReadonlySet<string> = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

// ─── Status display helpers ───────────────────────────────────────────────────

const STATUS_LABEL: Record<UploadStatus, string> = {
  pending:      "Uploaded · awaiting review",
  processing:   "Processing",
  needs_review: "Needs review",
  verified:     "Verified",
  failed:       "Failed",
  archived:     "Cancelled",
};

const STATUS_STYLE: Record<UploadStatus, React.CSSProperties> = {
  pending:      { background: "#fbebc8", color: "#8a6118", border: "1px dashed #e3b25c" },
  processing:   { background: "var(--lav)", color: "var(--violet)" },
  needs_review: { background: "#fef3c7", color: "#92400e" },
  verified:     { background: "#dcefe5", color: "#3d7a5b" },
  failed:       { background: "#fde8e8", color: "#c0392b" },
  archived:     { background: "var(--pearl)", color: "var(--mute)" },
};

// Plain-language explanation of what each status means to the student.
const STATUS_NOTE: Partial<Record<UploadStatus, string>> = {
  pending:      "Stored securely. Click Extract Results to read subjects and grades, then review before saving.",
  processing:   "Extraction is in progress. Check back shortly.",
  needs_review: "Results extracted — please review and edit any fields before saving.",
  verified:     "Confirmed and saved to your academic records.",
  failed:       "Extraction or upload failed. You can retry or enter results manually below.",
  archived:     "This upload was cancelled — the file has been removed.",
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
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
}

/** Client-side validation. Returns an error message, or null when valid. */
function validateFile(file: File): string | null {
  if (file.size === 0) return "That file is empty.";
  if (file.size > MAX_BYTES) {
    return `“${file.name}” is ${formatBytes(file.size)} — the maximum allowed size is 10 MB.`;
  }
  if (!ALLOWED_MIME.has(file.type)) {
    return `“${file.name}” isn't a supported format. Upload a PDF, JPG, PNG or WebP file.`;
  }
  return null;
}

// ─── Demo-only sample rows (never shown in Real Mode) ─────────────────────────

const DEMO_UPLOADS: Upload[] = [
  {
    id: "demo-1", profile_id: "demo", storage_path: "demo/sem5.pdf",
    original_name: "Semester5_Marksheet.pdf", mime_type: "application/pdf",
    file_size_bytes: 842000, status: "verified", semester_number: 5,
    ocr_output: null, error_message: null,
    created_at: "2026-11-28T09:15:00.000Z", updated_at: "2026-11-28T09:20:00.000Z",
  },
  {
    id: "demo-2", profile_id: "demo", storage_path: "demo/sem6.jpg",
    original_name: "Semester6_Result.jpg", mime_type: "image/jpeg",
    file_size_bytes: 1540000, status: "pending", semester_number: 6,
    ocr_output: null, error_message: null,
    created_at: "2026-12-10T14:02:00.000Z", updated_at: "2026-12-10T14:02:00.000Z",
  },
];

// ─── Main component ───────────────────────────────────────────────────────────

export default function MarksheetUploads() {
  const { mode } = useAppMode();
  const d = useAcademicData();
  const isDemo = mode === "demo";

  // ── State ──────────────────────────────────────────────────────────────────
  const [uploads, setUploads]     = useState<Upload[]>(() => (isDemo ? DEMO_UPLOADS : []));
  const [loading, setLoading]     = useState(!isDemo);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [semester, setSemester]   = useState<string>("1");
  const [file, setFile]           = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragging, setDragging]   = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [cancelMsg, setCancelMsg] = useState<Record<string, { ok: boolean; text: string }>>({});
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  // Extraction & Review state
  const [extractingId, setExtractingId] = useState<string | null>(null);
  const [reviewUploadId, setReviewUploadId] = useState<string | null>(null);
  const [reviewSem, setReviewSem] = useState<number>(1);
  const [reviewSgpa, setReviewSgpa] = useState<string>("");
  const [reviewCourses, setReviewCourses] = useState<ExtractedMarksheetCourse[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [reviewMsg, setReviewMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Fetch uploads (browser client — RLS ensures only own rows) ─────────────
  const fetchUploads = useCallback(async () => {
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("uploads")
        .select("id, profile_id, storage_path, original_name, mime_type, file_size_bytes, status, semester_number, ocr_output, error_message, created_at, updated_at")
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) {
        // Not authenticated → no session cookie → auth error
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
      setFetchError("Could not load uploads. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isDemo) return; // demo rows are static — never touch Supabase
    // Defer to a microtask so the effect body does not cascade synchronous
    // renders (react-hooks/set-state-in-effect).
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) void fetchUploads();
    });
    return () => {
      cancelled = true;
    };
  }, [isDemo, fetchUploads]);

  // ── File selection ──────────────────────────────────────────────────────────
  function pickFile(candidate: File | null | undefined) {
    if (!candidate) return;
    setUploadMsg(null);
    const err = validateFile(candidate);
    if (err) {
      setFile(null);
      setFileError(err);
      return;
    }
    setFileError(null);
    setFile(candidate);
  }

  function removeFile() {
    setFile(null);
    setFileError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function openPicker() {
    if (isDemo || uploading) return;
    fileInputRef.current?.click();
  }

  // ── Drag & drop ─────────────────────────────────────────────────────────────
  function onDragOver(e: React.DragEvent) {
    e.preventDefault();
    if (!isDemo && !uploading) setDragging(true);
  }
  function onDragLeave(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
  }
  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (isDemo || uploading) return;
    pickFile(e.dataTransfer.files?.[0]);
  }

  // ── Upload handler ──────────────────────────────────────────────────────────
  async function doUpload() {
    if (isDemo) return;
    if (!file) {
      setFileError("Choose a file to upload first.");
      return;
    }
    if (!semester) {
      setUploadMsg({ ok: false, text: "Select a semester before uploading." });
      return;
    }

    setUploading(true);
    setUploadMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("semesterNumber", semester);

      const result = await uploadMarksheet(fd);
      if (result.success) {
        setUploadMsg({
          ok: true,
          text: `“${file.name}” uploaded for Semester ${semester}. Status: Uploaded · awaiting review.`,
        });
        removeFile();
        await fetchUploads();
      } else {
        setUploadMsg({ ok: false, text: result.error });
      }
    } catch {
      setUploadMsg({
        ok: false,
        text: "Network error — the upload didn't complete. Check your connection and try again.",
      });
    } finally {
      setUploading(false);
    }
  }

  // ── Cancel handler ──────────────────────────────────────────────────────────
  async function handleCancel(uploadId: string) {
    setCancellingId(uploadId);
    setCancelMsg(prev => ({ ...prev, [uploadId]: { ok: false, text: "Cancelling…" } }));
    try {
      const result = await cancelUpload(uploadId);
      if (result.success) {
        setCancelMsg(prev => ({ ...prev, [uploadId]: { ok: true, text: "Upload cancelled." } }));
        await fetchUploads();
      } else {
        setCancelMsg(prev => ({ ...prev, [uploadId]: { ok: false, text: result.error } }));
      }
    } catch {
      setCancelMsg(prev => ({ ...prev, [uploadId]: { ok: false, text: "Network error — please try again." } }));
    } finally {
      setCancellingId(null);
    }
  }

  // ── Retry a failed upload ───────────────────────────────────────────────────
  // The original bytes are not retained for a failed upload, so retrying means
  // re-selecting the file. We pre-select the semester it was attempted for.
  function retryUpload(u: Upload) {
    if (u.semester_number) setSemester(String(u.semester_number));
    removeFile();
    setUploadMsg({
      ok: false,
      text: "Select the marksheet file again to retry — the previous attempt wasn't stored.",
    });
    if (fileInputRef.current) fileInputRef.current.click();
  }

  function openReview(upload: Upload, data: ExtractedMarksheetData) {
    setReviewUploadId(upload.id);
    setReviewSem(data.semesterNumber ?? upload.semester_number ?? 1);
    setReviewSgpa(data.sgpa != null ? String(data.sgpa) : "");
    setReviewCourses(
      data.courses.length > 0
        ? data.courses
        : [
            {
              code: "",
              name: "",
              credits: 3,
              internalMarks: null,
              externalMarks: null,
              totalMarks: null,
              grade: "A",
              gradePoint: 8,
              resultStatus: "pass",
            },
          ]
    );
    setReviewMsg(null);
  }

  async function handleExtract(u: Upload) {
    if (isDemo) return;
    setExtractingId(u.id);
    setCancelMsg((prev) => {
      const copy = { ...prev };
      delete copy[u.id];
      return copy;
    });
    const res = await extractMarksheetAction(u.id);
    setExtractingId(null);
    await fetchUploads();
    if (!res.success) {
      setCancelMsg((prev) => ({ ...prev, [u.id]: { ok: false, text: res.error } }));
      return;
    }
    openReview(u, res.extracted);
  }

  async function handleConfirmReview() {
    if (!reviewUploadId || isDemo) return;
    setConfirming(true);
    setReviewMsg(null);
    const cleaned = reviewCourses.filter((c) => c.code.trim() || c.name.trim());
    const sgpaVal = reviewSgpa.trim() ? Number(reviewSgpa) : null;
    const res = await confirmMarksheetResultsAction({
      uploadId: reviewUploadId,
      semesterNumber: reviewSem,
      sgpa: sgpaVal !== null && Number.isFinite(sgpaVal) ? sgpaVal : null,
      courses: cleaned,
    });
    setConfirming(false);
    if (!res.success) {
      setReviewMsg({ ok: false, text: res.error });
      return;
    }
    setReviewMsg({ ok: true, text: `Semester ${reviewSem} verified results saved!` });
    setReviewUploadId(null);
    await fetchUploads();
    d.reload();
  }

  const uploadDisabled = uploading || !file || isDemo;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <Card>
      <SectionHeader
        title="Marksheet Uploads"
        sub="Store your official university marksheets securely. Result extraction (OCR) is not configured yet, so uploads are kept for review."
      />

      {isDemo && (
        <div style={{
          display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap",
          marginBottom: 16, padding: "10px 14px", borderRadius: 14,
          background: "#fef9e7", border: "1px dashed #e3b25c", color: "#8a6118",
          fontSize: 13, fontWeight: 600,
        }}>
          <DemoBadge />
          <span>Demo Mode shows sample records only — uploading is disabled. Switch to Real Mode to upload your own marksheets.</span>
        </div>
      )}

      {/* ── Upload form ── */}
      <div style={{
        background: "var(--pearl)",
        borderRadius: 18,
        padding: "18px 20px",
        marginBottom: 20,
        boxShadow: "var(--inset)",
      }}>
        {/* Dropzone / selected-file chip */}
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onClick={file ? undefined : openPicker}
          role={file ? undefined : "button"}
          tabIndex={file ? undefined : 0}
          aria-disabled={isDemo}
          style={{
            border: `2px dashed ${dragging ? "var(--violet)" : file ? "var(--lav)" : "#d9d3ec"}`,
            background: dragging ? "rgba(123,131,232,.08)" : "#fff",
            borderRadius: 16,
            padding: file ? "12px 14px" : "26px 18px",
            textAlign: "center",
            transition: "border-color .15s, background .15s",
            cursor: file || isDemo ? "default" : "pointer",
            opacity: isDemo ? 0.75 : 1,
          }}
        >
          {file ? (
            <div style={{ display: "flex", alignItems: "center", gap: 12, textAlign: "left" }}>
              <FileIcon mime={file.type} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: "var(--ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {file.name}
                </div>
                <div style={{ fontSize: 11, color: "var(--mute)" }}>
                  {formatBytes(file.size)} · ready to upload
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); openPicker(); }}
                disabled={isDemo || uploading}
                style={{
                  padding: "5px 12px", borderRadius: 10, background: "var(--lav)",
                  color: "var(--violet)", border: "1px solid var(--lav)",
                  fontSize: 12, fontWeight: 600, cursor: isDemo || uploading ? "not-allowed" : "pointer",
                }}
              >
                Replace
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); removeFile(); }}
                disabled={isDemo || uploading}
                style={{
                  padding: "5px 10px", borderRadius: 10, background: "rgba(192,57,43,.08)",
                  color: "#c0392b", border: "1px solid rgba(192,57,43,.25)",
                  fontSize: 12, fontWeight: 600, cursor: isDemo || uploading ? "not-allowed" : "pointer",
                }}
                aria-label="Remove selected file"
              >
                ✕
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <svg viewBox="0 0 24 24" width={32} height={32} fill="none" stroke="var(--violet)" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
              </svg>
              <div style={{ fontSize: 14, fontWeight: 600, color: "var(--ink)" }}>
                {isDemo ? "Uploading is disabled in Demo Mode" : <>Drag &amp; drop your marksheet here</>}
              </div>
              {!isDemo && (
                <>
                  <div style={{ fontSize: 12, color: "var(--mute)" }}>or</div>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); openPicker(); }}
                    style={{
                      padding: "8px 18px", borderRadius: 12, background: "#fff",
                      color: "var(--violet)", border: "1.5px solid var(--lav)",
                      fontSize: 13, fontWeight: 600, cursor: "pointer", boxShadow: "var(--raise)",
                    }}
                  >
                    Browse files
                  </button>
                </>
              )}
              <div style={{ fontSize: 11, color: "var(--mute)", marginTop: 2 }}>
                PDF, JPG, PNG or WebP · max 10 MB
              </div>
            </div>
          )}
        </div>

        {/* Hidden input — accept is a hint; the server re-validates MIME + size */}
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPT}
          style={{ display: "none" }}
          onChange={(e) => {
            const candidate = e.target.files?.[0];
            e.target.value = ""; // allow re-selecting the same file
            pickFile(candidate);
          }}
          disabled={isDemo || uploading}
        />

        {/* File validation error */}
        {fileError && (
          <div style={{
            marginTop: 12, padding: "10px 14px", borderRadius: 12, fontSize: 13, fontWeight: 600,
            background: "#fde8e8", color: "#c0392b",
          }}>
            ✕ {fileError}
          </div>
        )}

        {/* Semester + Upload button */}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end", marginTop: 14 }}>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--mute)", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".04em" }}>
              Semester
            </label>
            <select
              value={semester}
              onChange={e => setSemester(e.target.value)}
              disabled={uploading || isDemo}
              style={{
                padding: "8px 12px", borderRadius: 12, border: "1.5px solid var(--lav)",
                background: "#fff", fontSize: 13, fontWeight: 600, color: "var(--ink)",
                cursor: uploadDisabled ? "not-allowed" : "pointer", boxShadow: "var(--raise)", outline: "none",
              }}
            >
              {Array.from({ length: 8 }, (_, i) => i + 1).map(n => (
                <option key={n} value={n}>Semester {n}</option>
              ))}
            </select>
          </div>

          <button
            onClick={doUpload}
            disabled={uploadDisabled}
            style={{
              padding: "10px 20px",
              borderRadius: 14,
              background: uploadDisabled
                ? "var(--lav)"
                : "linear-gradient(180deg,#8d94f0,var(--violet))",
              color: uploadDisabled ? "var(--mute)" : "#fff",
              border: 0,
              cursor: uploadDisabled ? "not-allowed" : "pointer",
              fontWeight: 600,
              fontSize: 14,
              boxShadow: uploadDisabled ? "none" : "0 1px 0 rgba(255,255,255,.5) inset,0 6px 0 #43367a,0 14px 22px rgba(91,75,154,.35)",
              transition: "all .15s",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            {uploading ? (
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

          {!file && !isDemo && (
            <div style={{ fontSize: 12, color: "var(--mute)", alignSelf: "center" }}>
              Select a file to enable uploading.
            </div>
          )}
        </div>

        {/* Upload progress bar */}
        {uploading && (
          <div style={{ marginTop: 12, height: 6, borderRadius: 99, background: "var(--lav)", overflow: "hidden" }}>
            <div style={{
              height: "100%", width: "60%", borderRadius: 99,
              background: "linear-gradient(90deg,#8d94f0,var(--violet))",
              animation: "uploadslide 1.1s ease-in-out infinite",
            }} />
          </div>
        )}

        {/* Upload result message */}
        {uploadMsg && (
          <div style={{
            marginTop: 12, padding: "10px 14px", borderRadius: 12, fontSize: 13, fontWeight: 600,
            background: uploadMsg.ok ? "#dcefe5" : "#fde8e8",
            color: uploadMsg.ok ? "#3d7a5b" : "#c0392b",
            display: "flex", alignItems: "center", gap: 8,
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
          padding: "24px 0", textAlign: "center", color: "var(--mute)", fontSize: 13,
          display: "flex", flexDirection: "column", alignItems: "center", gap: 10,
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
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: "var(--mute)", textTransform: "uppercase", letterSpacing: ".04em" }}>
              Your uploads
            </span>
            {isDemo && <DemoBadge />}
          </div>
          {uploads.map(u => {
            const msg = cancelMsg[u.id];
            const busy = cancellingId === u.id;
            return (
              <div key={u.id} style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "12px 16px", borderRadius: 16,
                background: "var(--pearl)", boxShadow: "var(--inset)", flexWrap: "wrap",
              }}>
                <FileIcon mime={u.mime_type} />

                <div style={{ flex: 1, minWidth: 160 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: "var(--ink)", marginBottom: 2 }}>
                    {u.original_name ?? "Uploaded file"}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--mute)", display: "flex", gap: 10, flexWrap: "wrap" }}>
                    {u.semester_number && <span>Semester {u.semester_number}</span>}
                    <span>{formatBytes(u.file_size_bytes)}</span>
                    <span>{formatDate(u.created_at)}</span>
                  </div>
                  {STATUS_NOTE[u.status] && (
                    <div style={{ fontSize: 11, color: "var(--mute)", marginTop: 3 }}>
                      {STATUS_NOTE[u.status]}
                    </div>
                  )}
                </div>

                <StatusBadge status={u.status} />

                {/* Extract / Review — real mode only */}
                {!isDemo && (u.status === "pending" || u.status === "needs_review" || u.status === "failed") && (
                  <>
                    {u.status === "needs_review" && u.ocr_output && (
                      <button
                        onClick={() => openReview(u, u.ocr_output as unknown as ExtractedMarksheetData)}
                        style={{
                          padding: "5px 12px", borderRadius: 10,
                          background: "rgba(79,70,229,.12)", color: "var(--acad-1)",
                          border: "1px solid rgba(79,70,229,.25)", fontSize: 12, fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Review &amp; Save
                      </button>
                    )}
                    <button
                      onClick={() => handleExtract(u)}
                      disabled={extractingId === u.id}
                      style={{
                        padding: "5px 12px", borderRadius: 10,
                        background: "linear-gradient(135deg,var(--acad-1),var(--acad-2))", color: "#fff",
                        border: 0, fontSize: 12, fontWeight: 600,
                        cursor: extractingId === u.id ? "not-allowed" : "pointer",
                      }}
                    >
                      {extractingId === u.id ? "Extracting…" : u.status === "needs_review" ? "Re-extract" : "Extract Results"}
                    </button>
                  </>
                )}

                {/* Cancel — only for pending, real mode only */}
                {u.status === "pending" && !isDemo && (
                  <button
                    onClick={() => handleCancel(u.id)}
                    disabled={busy}
                    style={{
                      padding: "5px 12px", borderRadius: 10,
                      background: "rgba(192,57,43,.08)", color: "#c0392b",
                      border: "1px solid rgba(192,57,43,.25)", fontSize: 12, fontWeight: 600,
                      cursor: busy ? "not-allowed" : "pointer", transition: "all .15s",
                    }}
                  >
                    {busy ? "Cancelling…" : "Cancel"}
                  </button>
                )}

                {/* Retry — only for failed, real mode only */}
                {u.status === "failed" && !isDemo && (
                  <button
                    onClick={() => retryUpload(u)}
                    style={{
                      padding: "5px 12px", borderRadius: 10,
                      background: "var(--lav)", color: "var(--violet)",
                      border: "1px solid var(--lav)", fontSize: 12, fontWeight: 600, cursor: "pointer",
                    }}
                  >
                    Try again
                  </button>
                )}

                {msg && (
                  <div style={{
                    width: "100%", marginTop: 4, fontSize: 12, fontWeight: 600,
                    color: msg.ok ? "#3d7a5b" : "#c0392b",
                  }}>
                    {msg.ok ? "✓" : "✕"} {msg.text}
                  </div>
                )}

                {u.error_message && (
                  <div style={{
                    width: "100%", marginTop: 4, fontSize: 11, color: "#c0392b",
                    background: "#fde8e8", borderRadius: 8, padding: "4px 10px",
                  }}>
                    {u.error_message}
                  </div>
                )}

                {/* Editable Review & Confirm panel */}
                {reviewUploadId === u.id && (
                  <div style={{
                    width: "100%", marginTop: 10, padding: 16, borderRadius: 16,
                    background: "#fff", border: "1.5px solid var(--lav)", display: "grid", gap: 12,
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 14, color: "var(--ink)" }}>
                          Review Extracted Results (Unverified Draft)
                        </div>
                        <div style={{ fontSize: 12, color: "var(--mute)" }}>
                          Verify or correct every subject, credit, mark, and grade before saving.
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-soft"
                        style={{ padding: "5px 12px", fontSize: 12 }}
                        onClick={() => setReviewUploadId(null)}
                      >
                        Close
                      </button>
                    </div>

                    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 700, color: "var(--mute)", display: "block", marginBottom: 4 }}>Semester</label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          className="field"
                          style={{ width: 90, padding: "6px 10px" }}
                          value={reviewSem}
                          onChange={(e) => setReviewSem(Number(e.target.value) || 1)}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 700, color: "var(--mute)", display: "block", marginBottom: 4 }}>SGPA (optional)</label>
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          max={10}
                          className="field"
                          style={{ width: 110, padding: "6px 10px" }}
                          value={reviewSgpa}
                          onChange={(e) => setReviewSgpa(e.target.value)}
                          placeholder="Auto"
                        />
                      </div>
                    </div>

                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                        <thead>
                          <tr style={{ textAlign: "left", color: "var(--mute)", borderBottom: "1px solid var(--lav)" }}>
                            <th style={{ padding: "6px 6px" }}>Code</th>
                            <th style={{ padding: "6px 6px" }}>Subject Name</th>
                            <th style={{ padding: "6px 6px" }}>Cr</th>
                            <th style={{ padding: "6px 6px" }}>Int</th>
                            <th style={{ padding: "6px 6px" }}>Ext</th>
                            <th style={{ padding: "6px 6px" }}>Total</th>
                            <th style={{ padding: "6px 6px" }}>Grade</th>
                            <th style={{ padding: "6px 6px" }}>GP</th>
                            <th style={{ padding: "6px 6px" }}>Status</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {reviewCourses.map((c, idx) => (
                            <tr key={idx} style={{ borderBottom: "1px solid rgba(230,224,245,.4)" }}>
                              <td style={{ padding: "6px 4px" }}>
                                <input className="field" style={{ width: 85, padding: "5px 7px", fontSize: 12 }} value={c.code}
                                  onChange={(e) => setReviewCourses((prev) => prev.map((r, i) => i === idx ? { ...r, code: e.target.value } : r))} />
                              </td>
                              <td style={{ padding: "6px 4px" }}>
                                <input className="field" style={{ minWidth: 160, padding: "5px 7px", fontSize: 12 }} value={c.name}
                                  onChange={(e) => setReviewCourses((prev) => prev.map((r, i) => i === idx ? { ...r, name: e.target.value } : r))} />
                              </td>
                              <td style={{ padding: "6px 4px" }}>
                                <input type="number" step="0.5" className="field" style={{ width: 55, padding: "5px 7px", fontSize: 12 }} value={c.credits}
                                  onChange={(e) => setReviewCourses((prev) => prev.map((r, i) => i === idx ? { ...r, credits: Number(e.target.value) || 0 } : r))} />
                              </td>
                              <td style={{ padding: "6px 4px" }}>
                                <input type="number" className="field" style={{ width: 55, padding: "5px 7px", fontSize: 12 }} value={c.internalMarks ?? ""}
                                  onChange={(e) => setReviewCourses((prev) => prev.map((r, i) => i === idx ? { ...r, internalMarks: e.target.value === "" ? null : Number(e.target.value) } : r))} />
                              </td>
                              <td style={{ padding: "6px 4px" }}>
                                <input type="number" className="field" style={{ width: 55, padding: "5px 7px", fontSize: 12 }} value={c.externalMarks ?? ""}
                                  onChange={(e) => setReviewCourses((prev) => prev.map((r, i) => i === idx ? { ...r, externalMarks: e.target.value === "" ? null : Number(e.target.value) } : r))} />
                              </td>
                              <td style={{ padding: "6px 4px" }}>
                                <input type="number" className="field" style={{ width: 60, padding: "5px 7px", fontSize: 12 }} value={c.totalMarks ?? ""}
                                  onChange={(e) => setReviewCourses((prev) => prev.map((r, i) => i === idx ? { ...r, totalMarks: e.target.value === "" ? null : Number(e.target.value) } : r))} />
                              </td>
                              <td style={{ padding: "6px 4px" }}>
                                <input className="field" style={{ width: 55, padding: "5px 7px", fontSize: 12 }} value={c.grade}
                                  onChange={(e) => setReviewCourses((prev) => prev.map((r, i) => i === idx ? { ...r, grade: e.target.value } : r))} />
                              </td>
                              <td style={{ padding: "6px 4px" }}>
                                <input type="number" step="0.5" className="field" style={{ width: 55, padding: "5px 7px", fontSize: 12 }} value={c.gradePoint ?? ""}
                                  onChange={(e) => setReviewCourses((prev) => prev.map((r, i) => i === idx ? { ...r, gradePoint: e.target.value === "" ? null : Number(e.target.value) } : r))} />
                              </td>
                              <td style={{ padding: "6px 4px" }}>
                                <select className="field" style={{ width: 82, padding: "5px 6px", fontSize: 12 }} value={c.resultStatus}
                                  onChange={(e) => setReviewCourses((prev) => prev.map((r, i) => i === idx ? { ...r, resultStatus: e.target.value as ResultStatus } : r))}>
                                  <option value="pass">pass</option>
                                  <option value="fail">fail</option>
                                  <option value="absent">absent</option>
                                </select>
                              </td>
                              <td style={{ padding: "6px 4px" }}>
                                <button
                                  type="button"
                                  onClick={() => setReviewCourses((prev) => prev.filter((_, i) => i !== idx))}
                                  style={{ background: "none", border: 0, color: "#c0392b", cursor: "pointer", fontWeight: 700 }}
                                  aria-label="Remove subject"
                                >
                                  ✕
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {reviewMsg && (
                      <div style={{
                        padding: "8px 12px", borderRadius: 10, fontSize: 12.5, fontWeight: 600,
                        background: reviewMsg.ok ? "#dcefe5" : "#fde8e8",
                        color: reviewMsg.ok ? "#3d7a5b" : "#c0392b",
                      }}>
                        {reviewMsg.text}
                      </div>
                    )}

                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn-soft"
                        style={{ padding: "8px 14px", fontSize: 12 }}
                        onClick={() =>
                          setReviewCourses((prev) => [
                            ...prev,
                            {
                              code: "",
                              name: "",
                              credits: 3,
                              internalMarks: null,
                              externalMarks: null,
                              totalMarks: null,
                              grade: "A",
                              gradePoint: 8,
                              resultStatus: "pass",
                            },
                          ])
                        }
                      >
                        + Add Subject
                      </button>
                      <button
                        type="button"
                        className="btn"
                        style={{ padding: "9px 18px", fontSize: 13 }}
                        onClick={handleConfirmReview}
                        disabled={confirming}
                      >
                        {confirming ? "Saving…" : "Confirm & Save Verified Results"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes uploadslide {
          0%   { transform: translateX(-60%); }
          100% { transform: translateX(180%); }
        }
      `}</style>

      <p style={{ fontSize: 12, color: "var(--mute)", marginTop: 16 }}>
        Uploaded marksheets are stored privately and are only visible to you. Uploading is separate
        from result extraction — no SGPA, CGPA, marks or credits are generated automatically.
      </p>
    </Card>
  );
}
