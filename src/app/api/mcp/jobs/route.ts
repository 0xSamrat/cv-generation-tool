import { NextRequest, NextResponse } from "next/server";
import { authGuard } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { McpJobQueue } from "@/models/mcp-job-queue";
import { Job } from "@/models/job";

// POST — receive jobs from MCP server
export async function POST(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { jobs } = await req.json();

    if (!Array.isArray(jobs) || jobs.length === 0) {
      return NextResponse.json(
        { error: "jobs array is required" },
        { status: 400 }
      );
    }

    // Validate each job has title, company, url
    for (const job of jobs) {
      if (!job.title || !job.company || !job.url) {
        return NextResponse.json(
          { error: "Each job must have title, company, and url" },
          { status: 400 }
        );
      }
    }

    await connectDB();

    // Queue for extension polling (existing flow)
    await McpJobQueue.create({
      userId: authResult.userId,
      jobs: jobs.map((j: { title: string; company: string; url: string; location?: string; description?: string }) => ({
        title: j.title,
        company: j.company,
        url: j.url,
        location: j.location || "",
        description: j.description || "",
      })),
    });

    // Also persist to Job collection for web app visibility
    let persisted = 0;
    for (const j of jobs) {
      try {
        await Job.findOneAndUpdate(
          { userId: authResult.userId, url: j.url },
          {
            $setOnInsert: {
              title: j.title,
              company: j.company,
              url: j.url,
              location: j.location || "",
              description: j.description || "",
              source: "mcp",
              status: "pending",
            },
          },
          { upsert: true }
        );
        persisted++;
      } catch {
        // Duplicate URL for this user — skip
      }
    }

    return NextResponse.json({ queued: jobs.length, persisted });
  } catch (error) {
    console.error("MCP jobs POST error:", error);
    return NextResponse.json(
      { error: "Failed to queue jobs" },
      { status: 500 }
    );
  }
}

// GET — polled by extension, returns queued jobs then deletes them
export async function GET(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;

  try {
    await connectDB();

    // Find all queued jobs for this user
    const queues = await McpJobQueue.find({ userId: authResult.userId });

    if (queues.length === 0) {
      return NextResponse.json({ jobs: [] });
    }

    // Collect all jobs
    const allJobs = queues.flatMap((q) => q.jobs);

    // Delete the queue entries (read-and-clear)
    await McpJobQueue.deleteMany({ userId: authResult.userId });

    return NextResponse.json({ jobs: allJobs });
  } catch (error) {
    console.error("MCP jobs GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch jobs" },
      { status: 500 }
    );
  }
}
