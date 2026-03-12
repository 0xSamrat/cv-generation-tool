import { NextRequest, NextResponse } from "next/server";
import { extractTextFromPdf } from "@/lib/pdf-extract";
import { ai } from "@/lib/ai";
import { authGuard } from "@/lib/auth-guard";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export async function POST(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "No PDF file provided" },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File size exceeds 10 MB limit" },
        { status: 400 }
      );
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json(
        { error: "Only PDF files are accepted" },
        { status: 400 }
      );
    }

    // Extract text from PDF
    const buffer = Buffer.from(await file.arrayBuffer());
    const rawText = await extractTextFromPdf(buffer);

    if (!rawText.trim()) {
      return NextResponse.json(
        {
          error:
            "Could not extract text from this PDF. It may be a scanned document. Please paste your CV text manually.",
        },
        { status: 422 }
      );
    }

    // Parse with AI provider
    const cvData = await ai.parseCv(rawText);

    return NextResponse.json(cvData);
  } catch (error) {
    console.error("parse-cv error:", error);
    return NextResponse.json(
      { error: "Failed to parse CV. Please try again." },
      { status: 500 }
    );
  }
}
