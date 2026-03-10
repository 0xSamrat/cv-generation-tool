import { NextRequest, NextResponse } from "next/server";
import { ai } from "@/lib/ai";
import { validateApiKey } from "@/lib/api-auth";
import type { CvData } from "@/types/cv";

export async function POST(req: NextRequest) {
  const authError = validateApiKey(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const { cvData, jobDescription } = body as {
      cvData: CvData;
      jobDescription: string;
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

    const tailored = await ai.tailorCv(cvData, jobDescription);

    return NextResponse.json(tailored);
  } catch (error) {
    console.error("tailor-cv error:", error);
    return NextResponse.json(
      { error: "Failed to tailor CV. Please try again." },
      { status: 500 }
    );
  }
}
