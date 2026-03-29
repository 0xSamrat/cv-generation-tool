import { NextRequest, NextResponse } from "next/server";
import { authGuard } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { Job } from "@/models/job";

// POST — mark selected jobs as "applying" for the extension to pick up
export async function POST(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { jobIds } = await req.json();

    if (!Array.isArray(jobIds) || jobIds.length === 0) {
      return NextResponse.json(
        { error: "jobIds array is required" },
        { status: 400 }
      );
    }

    await connectDB();

    const result = await Job.updateMany(
      {
        _id: { $in: jobIds },
        userId: authResult.userId,
        status: "pending",
      },
      { status: "applying" }
    );

    return NextResponse.json({ updated: result.modifiedCount });
  } catch (error) {
    console.error("Jobs apply error:", error);
    return NextResponse.json(
      { error: "Failed to start applying" },
      { status: 500 }
    );
  }
}
