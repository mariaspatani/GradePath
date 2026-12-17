import { writeFileSync } from "node:fs";
const out = [];
try {
  const res = await fetch(
    "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
  );
  const buf = new Uint8Array(await res.arrayBuffer());
  out.push(`fetched bytes: ${buf.length}`);

  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  out.push("version " + pdfjs.version);
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  out.push("pages " + doc.numPages);
  let all = "";
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    const txt = tc.items.map((it) => ("str" in it ? it.str : "")).join(" ").trim();
    out.push(`page ${p}: ${JSON.stringify(txt)}`);
    all += txt + "\n";
  }
  out.push("COMBINED: " + JSON.stringify(all.trim()));
} catch (e) {
  out.push("ERR " + ((e && e.stack) || e));
}
writeFileSync("tmp-pdf-result.txt", out.join("\n"));
console.log("WROTE_RESULT");
