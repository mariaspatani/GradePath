"use client";
/**
 * src/app/test-upload/UploadTestClient.tsx
 * DEVELOPMENT-ONLY. No imports from admin.ts. No secret key access.
 * Calls Server Actions from uploadActions.ts only.
 * Delete with page.tsx after test sign-off.
 */

import { useState, useTransition } from "react";
import { uploadMarksheet, cancelUpload } from "@/lib/actions/uploadActions";
import type { UploadResult, CancelResult } from "@/lib/actions/uploadActions";

// ─── Styles ──────────────────────────────────────────────────────────────────
const s = {
  box:  { border: "1px solid #d1d5db", borderRadius: 8, padding: 16, marginBottom: 16 } as React.CSSProperties,
  h2:   { fontSize: 14, fontWeight: 700, marginBottom: 10, margin: "0 0 10px" } as React.CSSProperties,
  btn:  { padding: "7px 14px", borderRadius: 6, background: "#1e40af", color: "#fff", border: 0, cursor: "pointer", fontSize: 12, marginRight: 8, marginTop: 6 } as React.CSSProperties,
  red:  { padding: "7px 14px", borderRadius: 6, background: "#b91c1c", color: "#fff", border: 0, cursor: "pointer", fontSize: 12, marginRight: 8, marginTop: 6 } as React.CSSProperties,
  inp:  { padding: "5px 8px", borderRadius: 5, border: "1px solid #d1d5db", fontSize: 12, width: 300, marginRight: 8 } as React.CSSProperties,
  pre:  { background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: 5, padding: 10, fontSize: 11, overflowX: "auto" as const, whiteSpace: "pre-wrap" as const, margin: "6px 0 0" },
  ok:   { color: "#15803d", fontWeight: 700 } as React.CSSProperties,
  err:  { color: "#b91c1c", fontWeight: 700 } as React.CSSProperties,
  note: { fontSize: 11, color: "#6b7280", marginTop: 4 } as React.CSSProperties,
};

type Entry = { label: string; result: UploadResult | CancelResult; ts: string };

export default function UploadTestClient() {
  const [log, setLog]       = useState<Entry[]>([]);
  const [uploadId, setUploadId] = useState("");
  const [t5Id, setT5Id]     = useState("");
  const [customId, setCustomId] = useState("");
  const [isPending, start]  = useTransition();

  function push(label: string, result: UploadResult | CancelResult) {
    setLog(prev => [{ label, result, ts: new Date().toLocaleTimeString() }, ...prev]);
    if ("success" in result && result.success && "uploadId" in result) {
      setUploadId(result.uploadId);
    }
  }

  // ── T1 / T2: upload from file input ────────────────────────────────────────
  function onFile(label: string, sem: string) {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      e.target.value = "";
      start(async () => {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("semesterNumber", sem);
        push(label, await uploadMarksheet(fd));
      });
    };
  }

  // ── T3 / T4: cancel using the auto-filled or typed uploadId ────────────────
  function cancel(label: string, id: string) {
    start(async () => { push(label, await cancelUpload(id)); });
  }

  // ── Validation buttons (T6–T11) ────────────────────────────────────────────
  function runValidation(label: string, buildFd: () => FormData | null, id?: string) {
    start(async () => {
      if (id !== undefined) {
        push(label, await cancelUpload(id));
      } else {
        const fd = buildFd!();
        if (!fd) return;
        push(label, await uploadMarksheet(fd));
      }
    });
  }

  return (
    <div>
      {/* ── Upload tests ── */}
      <div style={s.box}>
        <div style={s.h2}>T1 — Valid PDF upload (authenticated, semester 5)</div>
        <input type="file" accept=".pdf" onChange={onFile("T1 — PDF upload", "5")} disabled={isPending} />
        <p style={s.note}>Must be logged in. File must be PDF ≤ 10 MB.</p>
      </div>

      <div style={s.box}>
        <div style={s.h2}>T2 — Valid PNG upload (authenticated, semester 3)</div>
        <input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={onFile("T2 — PNG/image upload", "3")} disabled={isPending} />
        <p style={s.note}>Must be logged in. File must be PNG/JPEG/WebP ≤ 10 MB.</p>
      </div>

      {/* ── Cancellation tests ── */}
      <div style={s.box}>
        <div style={s.h2}>T3 / T4 — Cancel upload</div>
        <div>
          Upload ID:{" "}
          <input style={s.inp} value={uploadId} onChange={e => setUploadId(e.target.value)} placeholder="auto-filled from T1/T2 or paste here" />
        </div>
        <button style={s.btn} disabled={isPending || !uploadId}
          onClick={() => cancel("T3 — Cancel pending upload (expect success)", uploadId)}>
          T3 · Cancel (pending → archived)
        </button>
        <button style={s.red} disabled={isPending || !uploadId}
          onClick={() => cancel("T4 — Cancel archived upload (expect error)", uploadId)}>
          T4 · Cancel again (expect: not pending)
        </button>
      </div>

      <div style={s.box}>
        <div style={s.h2}>T5 — Cancel after Storage object manually deleted</div>
        <p style={s.note}>
          1. Upload via T1. 2. In Supabase Dashboard → Storage → marksheets, delete the object.
          3. Paste the uploadId below and click Cancel — should still succeed.
        </p>
        <input style={s.inp} value={t5Id} onChange={e => setT5Id(e.target.value)} placeholder="uploadId (pending, Storage object deleted)" />
        <button style={s.btn} disabled={isPending || !t5Id}
          onClick={() => cancel("T5 — Cancel (Storage already gone, expect success)", t5Id)}>
          T5 · Cancel
        </button>
      </div>

      {/* ── Validation rejections ── */}
      <div style={s.box}>
        <div style={s.h2}>T6–T11 — Validation rejections (all expect errors)</div>
        <p style={s.note}>Must be logged in. Each button sends an invalid request and should be rejected.</p>

        <button style={s.red} disabled={isPending}
          onClick={() => runValidation("T6 — Invalid UUID format (expect: Invalid upload ID)", () => null, "not-a-uuid")}>
          T6 · Bad UUID
        </button>

        <button style={s.red} disabled={isPending}
          onClick={() => runValidation("T7 — Non-existent UUID (expect: Upload not found)", () => null, "00000000-0000-0000-0000-000000000000")}>
          T7 · Non-existent
        </button>

        <button style={s.red} disabled={isPending}
          onClick={() => runValidation("T8 — Bad MIME type (expect: rejected)", () => {
            const fd = new FormData();
            fd.append("file", new File(["hello"], "test.txt", { type: "text/plain" }));
            fd.append("semesterNumber", "5");
            return fd;
          })}>
          T8 · text/plain file
        </button>

        <button style={s.red} disabled={isPending}
          onClick={() => runValidation("T9 — Oversized 11 MB (expect: rejected)", () => {
            const fd = new FormData();
            fd.append("file", new File([new Uint8Array(11 * 1024 * 1024)], "big.pdf", { type: "application/pdf" }));
            fd.append("semesterNumber", "5");
            return fd;
          })}>
          T9 · 11 MB PDF
        </button>

        <button style={s.red} disabled={isPending}
          onClick={() => runValidation("T10 — Semester 99 (expect: rejected)", () => {
            const fd = new FormData();
            fd.append("file", new File(["%PDF-1.4"], "x.pdf", { type: "application/pdf" }));
            fd.append("semesterNumber", "99");
            return fd;
          })}>
          T10 · Semester 99
        </button>

        <button style={s.red} disabled={isPending}
          onClick={() => runValidation("T11 — No file field (expect: rejected)", () => {
            const fd = new FormData();
            fd.append("semesterNumber", "5");
            return fd;
          })}>
          T11 · No file
        </button>
      </div>

      {/* ── Custom cancel ID ── */}
      <div style={s.box}>
        <div style={s.h2}>Custom cancel (T13 cross-ownership test — User B side)</div>
        <p style={s.note}>
          Log in as User B in an incognito window. Paste User A&apos;s uploadId here and click Cancel.
          Expect: &quot;Upload not found.&quot;
        </p>
        <input style={s.inp} value={customId} onChange={e => setCustomId(e.target.value)} placeholder="User A uploadId" />
        <button style={s.red} disabled={isPending || !customId}
          onClick={() => cancel("T13 — Cross-ownership cancel (expect: Upload not found)", customId)}>
          T13 · Cancel as different user
        </button>
      </div>

      {/* ── T12 / T13 notes ── */}
      <div style={{ ...s.box, background: "#fef9c3" }}>
        <div style={s.h2}>T12 / T13 — Requires manual browser steps</div>
        <ul style={{ fontSize: 12, lineHeight: 1.8, margin: 0, paddingLeft: 18 }}>
          <li><strong>T12 (unauthenticated):</strong> Open this page in a fresh incognito window without logging in.
            Click T8–T11 buttons. All must return <code>Authentication required.</code></li>
          <li><strong>T13 (cross-ownership):</strong> Upload as User A (T1), note the uploadId.
            Log in as User B in incognito. Paste User A&apos;s ID in the Custom cancel field above.
            Must return <code>Upload not found.</code></li>
        </ul>
      </div>

      {/* ── Results log ── */}
      <div style={s.box}>
        <div style={s.h2}>Results log (most recent first)</div>
        {log.length === 0 && <div style={{ color: "#9ca3af", fontSize: 12 }}>No results yet.</div>}
        {log.map((e, i) => (
          <div key={i} style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 12 }}>
              <span style={{ color: "#9ca3af" }}>[{e.ts}]</span>{" "}
              <strong>{e.label}</strong>{" — "}
              {"success" in e.result
                ? e.result.success
                  ? <span style={s.ok}>✅ PASS</span>
                  : <span style={s.err}>❌ {e.result.error}</span>
                : null}
            </div>
            <pre style={s.pre}>{JSON.stringify(e.result, null, 2)}</pre>
          </div>
        ))}
      </div>

      {isPending && <div style={{ color: "#6b7280", fontSize: 12 }}>⏳ Running…</div>}
    </div>
  );
}
