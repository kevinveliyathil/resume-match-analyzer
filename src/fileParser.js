/**
 * Client-side file parser for .txt, .md, and .pdf resumes.
 * Everything runs locally in the browser so user resumes never leave their device.
 */

const PDFJS_CDN = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.min.mjs";
const PDFJS_WORKER_CDN = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.worker.min.mjs";

let pdfjsPromise = null;

async function loadPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import(PDFJS_CDN).then((lib) => {
      lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN;
      return lib;
    });
  }
  return pdfjsPromise;
}

/**
 * Extracts plain text from an uploaded File (.txt, .md, .csv, or .pdf).
 */
export async function extractTextFromFile(file) {
  if (!file) throw new Error("No file selected.");

  const name = file.name.toLowerCase();
  if (name.endsWith(".txt") || name.endsWith(".md") || file.type.startsWith("text/")) {
    return await file.text();
  }

  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    let pdfjs;
    try {
      pdfjs = await loadPdfJs();
    } catch {
      throw new Error(
        "Could not load the PDF parser (check your internet connection) or paste your resume text directly."
      );
    }

    const buffer = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data: buffer }).promise;
    const pages = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const text = content.items.map((item) => item.str).join(" ");
      pages.push(text);
    }
    return pages.join("\n\n").trim();
  }

  throw new Error("Unsupported file format. Please upload a .pdf, .txt, or .md file.");
}
