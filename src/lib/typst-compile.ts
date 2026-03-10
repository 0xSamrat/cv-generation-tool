import { readFileSync } from "fs";
import path from "path";
import type { CvData } from "@/types/cv";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { NodeCompiler } = require("@myriaddreamin/typst-ts-node-compiler");

const TEMPLATES_DIR = path.join(process.cwd(), "src/templates");

/**
 * Compiles a Typst CV template with the given data into a PDF buffer.
 *
 * @param templateId - One of: modern, minimal, sidebar, academic
 * @param cvData     - Structured CV data
 * @param accentColor - Optional hex colour (e.g. "#2563eb")
 * @returns PDF as a Buffer
 */
export function compileCvPdf(
  templateId: string,
  cvData: CvData,
  accentColor?: string
): Buffer {
  const typPath = path.join(TEMPLATES_DIR, `${templateId}.typ`);
  const typSource = readFileSync(typPath, "utf-8");

  const compiler = NodeCompiler.create({ workspace: process.cwd() });
  compiler.addSource(typPath, typSource);

  const inputs: Record<string, string> = {
    data: JSON.stringify(cvData),
  };
  if (accentColor) {
    inputs.accent = accentColor;
  }

  const pdf = compiler.pdf({ mainFilePath: typPath, inputs });

  if (!pdf) {
    throw new Error(`Typst compilation failed for template "${templateId}"`);
  }

  return Buffer.from(pdf);
}
