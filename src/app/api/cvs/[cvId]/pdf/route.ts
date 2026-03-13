import { NextRequest, NextResponse } from "next/server";
import { authGuard } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { Cv } from "@/models/cv";
import { getFromR2 } from "@/lib/r2";

// GET /api/cvs/[cvId]/pdf — download the original uploaded PDF
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ cvId: string }> }
) {
  try {
    const authResult = await authGuard(req);
    if (authResult instanceof NextResponse) return authResult;
    const { userId } = authResult;
    const { cvId } = await params;

    await connectDB();
    const cv = await Cv.findOne({ _id: cvId, userId }).select("pdfKey name").lean();
    if (!cv) {
      return NextResponse.json({ error: "CV not found" }, { status: 404 });
    }
    if (!cv.pdfKey) {
      return NextResponse.json({ error: "No PDF stored for this CV" }, { status: 404 });
    }

    const buffer = await getFromR2(cv.pdfKey);

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${cv.name || "cv"}.pdf"`,
      },
    });
  } catch (error) {
    console.error("PDF download error:", error);
    return NextResponse.json({ error: "Failed to fetch PDF" }, { status: 500 });
  }
}
