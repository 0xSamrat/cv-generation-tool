import { NextRequest, NextResponse } from "next/server";
import { authGuard } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { Cv } from "@/models/cv";
import { extractTextFromPdf } from "@/lib/pdf-extract";
import { ai } from "@/lib/ai";
import { uploadToR2, cvPdfKey } from "@/lib/r2";

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB
const MAX_CVS_PER_USER = 5;

// GET /api/cvs — list all CVs for the authenticated user
export async function GET(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;
  const { userId } = authResult;

  await connectDB();
  const cvs = await Cv.find({ userId })
    .sort({ createdAt: -1 })
    .select("name pdfKey createdAt updatedAt")
    .lean();

  return NextResponse.json(cvs);
}

// POST /api/cvs — upload & parse a new CV
export async function POST(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;
  const { userId } = authResult;

  try {
    await connectDB();

    // Check CV limit
    const count = await Cv.countDocuments({ userId });
    if (count >= MAX_CVS_PER_USER) {
      return NextResponse.json(
        { error: `Maximum ${MAX_CVS_PER_USER} CVs allowed. Delete one to upload a new one.` },
        { status: 400 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No PDF file provided" }, { status: 400 });
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "File size exceeds 100 MB limit" }, { status: 400 });
    }
    if (file.type !== "application/pdf") {
      return NextResponse.json({ error: "Only PDF files are accepted" }, { status: 400 });
    }

    // Extract text and parse
    const buffer = Buffer.from(await file.arrayBuffer());
    const rawText = await extractTextFromPdf(buffer);

    if (!rawText.trim()) {
      return NextResponse.json(
        { error: "Could not extract text from this PDF. It may be a scanned document." },
        { status: 422 }
      );
    }

    const cvData = await ai.parseCv(rawText);

    // Auto-generate name from contact name + title
    const autoName =
      [cvData.contact?.name, cvData.contact?.title].filter(Boolean).join(" — ") ||
      `CV ${count + 1}`;

    // Create CV document
    const cv = await Cv.create({
      userId,
      name: autoName,
      cvData,
    });

    // Upload original PDF to R2 (non-blocking)
    if (process.env.R2_ENDPOINT) {
      const key = cvPdfKey(userId, cv._id.toString());
      uploadToR2(key, buffer, "application/pdf")
        .then(async () => {
          await Cv.findByIdAndUpdate(cv._id, { $set: { pdfKey: key } });
        })
        .catch((err) => console.error("R2 upload failed:", err));
    }

    return NextResponse.json({
      _id: cv._id,
      name: cv.name,
      cvData: cv.cvData,
      createdAt: cv.createdAt,
    });
  } catch (error) {
    console.error("CV upload error:", error);
    return NextResponse.json({ error: "Failed to upload CV" }, { status: 500 });
  }
}
