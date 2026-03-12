import { NextRequest, NextResponse } from "next/server";
import { ai } from "@/lib/ai";
import { compileCvPdf } from "@/lib/typst-compile";
import { authGuard } from "@/lib/auth-guard";
import type { CvData } from "@/types/cv";

const VALID_TEMPLATES = ["modern", "minimal", "sidebar", "academic", "professional"];

/**
 * Combined endpoint for browser extension:
 * Takes stored CV data + job description → tailors → generates PDF in one call.
 *
 * POST /api/tailor-and-generate
 * Body: { cvData, jobDescription, templateId, accentColor? }
 * Returns: PDF binary (application/pdf)
 */
export async function POST(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();
    const { cvData, jobDescription, templateId, accentColor } = body as {
      cvData: CvData;
      jobDescription: string;
      templateId: string;
      accentColor?: string;
    };

    if (!cvData || !cvData.contact?.name) {
      return NextResponse.json(
        { error: "Invalid or missing CV data" },
        { status: 400 }
      );
    }

    if (!jobDescription?.trim()) {
      return NextResponse.json(
        { error: "Job description is required" },
        { status: 400 }
      );
    }

    if (!templateId || !VALID_TEMPLATES.includes(templateId)) {
      return NextResponse.json(
        { error: `Invalid template. Choose one of: ${VALID_TEMPLATES.join(", ")}` },
        { status: 400 }
      );
    }

    // Step 1: Tailor CV to job description
    const tailored = await ai.tailorCv(cvData, jobDescription);

    // Step 2: Generate PDF from tailored CV
    const pdf = compileCvPdf(templateId, tailored, accentColor);

    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${tailored.contact.name.replace(/[^a-zA-Z0-9]/g, "_")}_CV.pdf"`,
      },
    });
  } catch (error) {
    console.error("tailor-and-generate error:", error);
    return NextResponse.json(
      { error: "Failed to tailor and generate PDF. Please try again." },
      { status: 500 }
    );
  }
}
