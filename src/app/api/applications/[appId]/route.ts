import { NextRequest, NextResponse } from "next/server";
import { authGuard } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { Application } from "@/models/application";

// PATCH /api/applications/[appId] — update status
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ appId: string }> }
) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;
  const { userId } = authResult;
  const { appId } = await params;

  const body = await req.json();

  await connectDB();

  // If marking as submitted, set appliedAt
  if (body.status === "submitted" && !body.appliedAt) {
    body.appliedAt = new Date();
  }

  const app = await Application.findOneAndUpdate(
    { _id: appId, userId },
    { $set: body },
    { new: true }
  ).lean();

  if (!app) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  return NextResponse.json(app);
}

// DELETE /api/applications/[appId]
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ appId: string }> }
) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;
  const { userId } = authResult;
  const { appId } = await params;

  await connectDB();
  const app = await Application.findOneAndDelete({ _id: appId, userId });
  if (!app) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
