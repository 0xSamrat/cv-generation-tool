import { NextRequest, NextResponse } from "next/server";
import { authGuard } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { Application } from "@/models/application";

// GET /api/applications — list all applications for the user
export async function GET(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;
  const { userId } = authResult;

  await connectDB();
  const apps = await Application.find({ userId })
    .sort({ createdAt: -1 })
    .select("jobTitle company jobUrl status appliedAt createdAt")
    .lean();

  return NextResponse.json(apps);
}

// POST /api/applications — create a new application record
export async function POST(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;
  const { userId } = authResult;

  const body = await req.json();

  await connectDB();
  const app = await Application.create({
    userId,
    jobTitle: body.jobTitle || "",
    company: body.company || "",
    jobUrl: body.jobUrl || "",
    jobDescription: body.jobDescription || "",
    status: body.status || "generated",
    tailoredCvData: body.tailoredCvData || null,
    resumePdfUrl: body.resumePdfUrl || "",
    appliedAt: body.status === "submitted" ? new Date() : null,
  });

  return NextResponse.json(app, { status: 201 });
}
