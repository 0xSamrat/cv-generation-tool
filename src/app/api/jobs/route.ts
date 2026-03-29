import { NextRequest, NextResponse } from "next/server";
import { authGuard } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { Job } from "@/models/job";

// DELETE — bulk delete jobs by IDs
export async function DELETE(req: NextRequest) {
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

    const result = await Job.deleteMany({
      _id: { $in: jobIds },
      userId: authResult.userId,
    });

    return NextResponse.json({ deleted: result.deletedCount });
  } catch (error) {
    console.error("Jobs bulk DELETE error:", error);
    return NextResponse.json(
      { error: "Failed to delete jobs" },
      { status: 500 }
    );
  }
}

// GET — list jobs for authenticated user
export async function GET(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;

  try {
    await connectDB();

    const statusParam = req.nextUrl.searchParams.get("status");
    const filter: Record<string, unknown> = { userId: authResult.userId };

    if (statusParam) {
      const statuses = statusParam.split(",").map((s) => s.trim());
      filter.status = { $in: statuses };
    } else {
      // By default, exclude removed jobs
      filter.status = { $ne: "removed" };
    }

    const jobs = await Job.find(filter).sort({ createdAt: -1 }).lean();
    return NextResponse.json(jobs);
  } catch (error) {
    console.error("Jobs GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch jobs" },
      { status: 500 }
    );
  }
}
