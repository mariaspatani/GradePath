/**
 * src/app/test-upload/page.tsx
 * DEVELOPMENT-ONLY — returns 404 in production via notFound().
 * Delete this file and UploadTestClient.tsx after test sign-off.
 */
import { notFound } from "next/navigation";
import UploadTestClient from "./UploadTestClient";

export default function TestUploadPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <div style={{ fontFamily: "monospace", maxWidth: 820, margin: "40px auto", padding: "0 20px" }}>
      <div style={{
        background: "#fef3c7", border: "2px solid #f59e0b",
        borderRadius: 8, padding: "10px 16px", marginBottom: 24, fontSize: 13,
      }}>
        ⚠️ <strong>DEV ONLY</strong> — this page returns 404 in production.
        Delete <code>src/app/test-upload/</code> after all tests pass.
      </div>
      <h1 style={{ fontSize: 20, marginBottom: 8 }}>GradePath · Upload Actions Test</h1>
      <p style={{ fontSize: 13, color: "#6b7280", marginBottom: 24 }}>
        Tests T1–T13. Must be logged in for most tests. See T12/T13 notes below.
      </p>
      <UploadTestClient />
    </div>
  );
}
