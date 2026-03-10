import type { TextItem } from "pdfjs-dist/types/src/display/api";

/**
 * Extracts all text content from a PDF buffer.
 * Returns the raw text with pages separated by double newlines.
 */
export async function extractTextFromPdf(
  pdfBuffer: Buffer
): Promise<string> {
  // Dynamic import for CJS module compatibility
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const pdfjsLib = require("pdfjs-dist/legacy/build/pdf.js");

  const pdf = await pdfjsLib.getDocument({
    data: new Uint8Array(pdfBuffer),
  }).promise;

  const pageTexts: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items
      .filter((item: TextItem) => item.str)
      .map((item: TextItem) => item.str)
      .join(" ");
    pageTexts.push(text);
  }

  return pageTexts.join("\n\n");
}
