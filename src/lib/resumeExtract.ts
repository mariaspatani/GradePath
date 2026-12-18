/**
 * src/lib/resumeExtract.ts
 *
 * Client-side resume text extraction for the Career module's Resume Analyser.
 *
 * Supported inputs
 *   - PDF          → parsed in the browser with pdf.js. The file is never
 *                    uploaded anywhere, so the resume contents stay on the
 *                    user's device (privacy by design).
 *   - TXT / MD     → read directly as UTF-8 text.
 *
 * Responsibilities
 *   - Validate file type and size before doing any work.
 *   - Handle multi-page PDFs.
 *   - Detect image-only / scanned PDFs (pages with no extractable text) and
 *     tell the caller that OCR would be required.
 *
 * This module is pure logic — it knows nothing about React or the UI.
 */

export type ResumeFileKind = "pdf" | "txt" | "docx";

export interface ExtractedResume {
  fileName: string;
  fileSize: number;
  kind: ResumeFileKind;
  /** Normalised, readable text extracted from the file. */
  text: string;
  charCount: number;
  wordCount: number;
  /** Page count for PDFs, null for text files. */
  pageCount: number | null;
  /** True when a PDF had pages but almost no extractable text. */
  likelyScanned: boolean;
  /** Non-fatal advice (e.g. "OCR required"), or null. */
  warning: string | null;
}

export type ResumeExtractErrorCode =
  | "unsupported-type"
  | "too-large"
  | "empty"
  | "unreadable"
  | "no-text";

export class ResumeExtractError extends Error {
  code: ResumeExtractErrorCode;
  constructor(code: ResumeExtractErrorCode, message: string) {
    super(message);
    this.name = "ResumeExtractError";
    this.code = code;
  }
}

/** Maximum accepted resume size (5 MB is generous for a text resume). */
export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

/** Value for the <input type="file"> accept attribute. */
export const RESUME_ACCEPT =
  ".pdf,.txt,.md,.markdown,.text,.docx,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** Human-readable byte size. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function detectKind(file: File): ResumeFileKind | null {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf") || file.type === "application/pdf") return "pdf";
  if (
    name.endsWith(".docx") ||
    file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return "docx";
  }
  if (
    /\.(txt|md|markdown|text)$/.test(name) ||
    file.type === "text/plain" ||
    file.type === "text/markdown"
  ) {
    return "txt";
  }
  return null;
}

/** Validates a file synchronously and returns its detected kind. Throws on failure. */
export function validateResumeFile(file: File): ResumeFileKind {
  const kind = detectKind(file);
  if (!kind) {
    throw new ResumeExtractError(
      "unsupported-type",
      `“${file.name}” isn't a supported format. Please upload a PDF, DOCX, or plain-text (.txt) resume.`
    );
  }
  if (file.size === 0) {
    throw new ResumeExtractError("empty", `“${file.name}” is empty.`);
  }
  if (file.size > MAX_RESUME_BYTES) {
    throw new ResumeExtractError(
      "too-large",
      `That file is ${formatBytes(file.size)} — the maximum allowed size is ${formatBytes(
        MAX_RESUME_BYTES
      )}.`
    );
  }
  return kind;
}

function normalise(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n") // trailing whitespace on lines
    .replace(/[ \t]{2,}/g, " ") // collapse runs of spaces
    .replace(/\n{3,}/g, "\n\n") // collapse blank-line runs
    .trim();
}

function countWords(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

async function extractPdfText(
  file: File
): Promise<{ text: string; pageCount: number }> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");

  // Load the worker matching the installed pdf.js version. Extracted text never
  // leaves the browser; only the worker script itself is fetched.
  pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/legacy/build/pdf.worker.min.mjs`;

  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({
    data,
    isEvalSupported: false,
    useSystemFonts: true,
  }).promise;

  try {
    const pageCount = doc.numPages;
    const parts: string[] = [];
    for (let i = 1; i <= pageCount; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
      parts.push(pageText);
    }
    return { text: parts.join("\n\n"), pageCount };
  } finally {
    await doc.destroy();
  }
}

/**
 * Extracts readable text from a PDF or text resume.
 *
 * @throws {ResumeExtractError} when the file is invalid, unreadable or empty.
 */
export async function extractResumeText(file: File): Promise<ExtractedResume> {
  const kind = validateResumeFile(file);

  let raw = "";
  let pageCount: number | null = null;

  try {
    if (kind === "pdf") {
      const result = await extractPdfText(file);
      raw = result.text;
      pageCount = result.pageCount;
    } else if (kind === "docx") {
      const mammoth = await import("mammoth");
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      raw = result.value ?? "";
    } else {
      raw = await file.text();
    }
  } catch (err) {
    if (err instanceof ResumeExtractError) throw err;
    throw new ResumeExtractError(
      "unreadable",
      `We couldn't read “${file.name}”. It may be corrupted or password-protected.`
    );
  }

  const text = normalise(raw);

  // Scanned / image-only PDFs yield pages but no text layer.
  if (kind === "pdf") {
    const nonSpace = text.replace(/\s/g, "").length;
    const threshold = Math.max(40, (pageCount ?? 1) * 40);
    if (nonSpace < threshold) {
      return {
        fileName: file.name,
        fileSize: file.size,
        kind,
        text,
        charCount: text.length,
        wordCount: countWords(text),
        pageCount,
        likelyScanned: true,
        warning:
          "This PDF appears to be a scanned image or uses text-as-graphics, so we couldn't read a text layer from it. OCR would be required to extract text from a scanned resume. Please upload a text-based PDF, a .txt file, or paste your resume text manually.",
      };
    }
  }

  if (!text) {
    throw new ResumeExtractError(
      "no-text",
      `We couldn't find any readable text in “${file.name}”.`
    );
  }

  return {
    fileName: file.name,
    fileSize: file.size,
    kind,
    text,
    charCount: text.length,
    wordCount: countWords(text),
    pageCount,
    likelyScanned: false,
    warning: null,
  };
}
