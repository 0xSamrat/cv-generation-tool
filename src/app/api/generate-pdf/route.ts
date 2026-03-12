import { NextRequest, NextResponse } from "next/server";
import { compileCvPdf } from "@/lib/typst-compile";
import { getTemplate } from "@/templates/registry";
import { authGuard } from "@/lib/auth-guard";
import type { CvData } from "@/types/cv";

const VALID_TEMPLATES = ["modern", "minimal", "sidebar", "academic", "professional"];

export async function POST(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();
    const { cvData, templateId, accentColor } = body as {
      cvData: CvData;
      templateId: string;
      accentColor?: string;
    };

    if (!cvData || !cvData.contact?.name) {
      return NextResponse.json(
        { error: "Invalid or missing CV data" },
        { status: 400 }
      );
    }

    if (!templateId || !VALID_TEMPLATES.includes(templateId)) {
      return NextResponse.json(
        { error: `Invalid template. Choose one of: ${VALID_TEMPLATES.join(", ")}` },
        { status: 400 }
      );
    }

    const template = getTemplate(templateId);
    if (accentColor && template && template.accentColors.length > 0) {
      // Validate hex colour format
      if (!/^#[0-9a-fA-F]{6}$/.test(accentColor)) {
        return NextResponse.json(
          { error: "accentColor must be a valid hex colour (e.g. #2563eb)" },
          { status: 400 }
        );
      }
    }

    const pdf = compileCvPdf(templateId, cvData, accentColor);

    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="cv.pdf"',
      },
    });
  } catch (error) {
    console.error("generate-pdf error:", error);
    return NextResponse.json(
      { error: "Failed to generate PDF. Please try again." },
      { status: 500 }
    );
  }
}
