import { NextRequest, NextResponse } from "next/server";
import { authGuard } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { Cv } from "@/models/cv";
import { deleteFromR2 } from "@/lib/r2";

// GET /api/cvs/[cvId] — get a single CV
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ cvId: string }> }
) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;
  const { userId } = authResult;
  const { cvId } = await params;

  await connectDB();
  const cv = await Cv.findOne({ _id: cvId, userId }).lean();
  if (!cv) {
    return NextResponse.json({ error: "CV not found" }, { status: 404 });
  }

  return NextResponse.json(cv);
}

// PATCH /api/cvs/[cvId] — update CV data
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ cvId: string }> }
) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;
  const { userId } = authResult;
  const { cvId } = await params;

  const body = await req.json();

  await connectDB();
  const cv = await Cv.findOneAndUpdate(
    { _id: cvId, userId },
    { $set: body },
    { new: true }
  ).lean();

  if (!cv) {
    return NextResponse.json({ error: "CV not found" }, { status: 404 });
  }

  return NextResponse.json(cv);
}

// DELETE /api/cvs/[cvId] — delete a CV
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ cvId: string }> }
) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;
  const { userId } = authResult;
  const { cvId } = await params;

  await connectDB();
  const cv = await Cv.findOneAndDelete({ _id: cvId, userId });
  if (!cv) {
    return NextResponse.json({ error: "CV not found" }, { status: 404 });
  }

  // Delete PDF from R2 (non-blocking)
  if (cv.pdfKey && process.env.R2_ENDPOINT) {
    deleteFromR2(cv.pdfKey).catch((err) =>
      console.error("R2 delete failed:", err)
    );
  }

  return NextResponse.json({ success: true });
}
