import { NextRequest, NextResponse } from "next/server";
import { authGuard } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { Job } from "@/models/job";

// PATCH — update job status
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const { status } = await req.json();

    const validStatuses = ["pending", "applying", "applied", "failed", "removed"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: `Invalid status. Must be one of: ${validStatuses.join(", ")}` },
        { status: 400 }
      );
    }

    await connectDB();

    const job = await Job.findOneAndUpdate(
      { _id: id, userId: authResult.userId },
      { status },
      { new: true }
    ).lean();

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    return NextResponse.json(job);
  } catch (error) {
    console.error("Job PATCH error:", error);
    return NextResponse.json(
      { error: "Failed to update job" },
      { status: 500 }
    );
  }
}

// DELETE — hard delete a job
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    await connectDB();

    const result = await Job.findOneAndDelete({
      _id: id,
      userId: authResult.userId,
    });

    if (!result) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Job DELETE error:", error);
    return NextResponse.json(
      { error: "Failed to delete job" },
      { status: 500 }
    );
  }
}
