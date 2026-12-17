// Temporary verification: build a minimal 2-page PDF, then extract text with
// pdfjs-dist (legacy build, Node) to confirm the extraction approach works.
import { writeFileSync, readFileSync } from "node:fs";

function makePdf() {
  const objs = {};
  objs[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objs[2] = "<< /Type /Pages /Kids [3 0 R 6 0 R] /Count 2 >>";
  objs[3] =
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>";
  const t1 = "BT /F1 24 Tf 72 700 Td (Anjali Menon - Frontend Engineer) Tj ET";
  objs[4] = `<< /Length ${t1.length} >>\nstream\n${t1}\nendstream`;
  objs[5] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";
  objs[6] =
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 7 0 R /Resources << /Font << /F1 5 0 R >> >> >>";
  const t2 = "BT /F1 24 Tf 72 700 Td (Skills React TypeScript Node SQL) Tj ET";
  objs[7] = `<< /Length ${t2.length} >>\nstream\n${t2}\nendstream`;

  let pdf = "%PDF-1.4\n";
  const offsets = {};
  for (let i = 1; i <= 7; i++) {
    offsets[i] = Buffer.byteLength(pdf, "latin1");
    pdf += `${i} 0 obj\n${objs[i]}\nendobj\n`;
  }
  const xrefPos = Buffer.byteLength(pdf, "latin1");
  pdf += "xref\n0 8\n0000000000 65535 f \n";
  for (let i = 1; i <= 7; i++) {
    pdf += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
  }
  pdf += `trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
  return Buffer.from(pdf, "latin1");
}

writeFileSync("tmp-test.pdf", makePdf());
console.log("wrote tmp-test.pdf");

try {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  console.log("imported pdfjs, version:", pdfjs.version);
  const data = new Uint8Array(readFileSync("tmp-test.pdf"));
  const doc = await pdfjs.getDocument({ data, useSystemFonts: true }).promise;
  console.log("numPages:", doc.numPages);

  let all = "";
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    const txt = tc.items.map((it) => ("str" in it ? it.str : "")).join(" ").trim();
    console.log(`page ${p}:`, JSON.stringify(txt));
    all += txt + "\n";
  }
  console.log("COMBINED:", JSON.stringify(all.trim()));
  writeFileSync("tmp-pdf-error.txt", "OK");
} catch (e) {
  writeFileSync("tmp-pdf-error.txt", String((e && e.stack) || e));
  console.log("ERROR WRITTEN");
}
