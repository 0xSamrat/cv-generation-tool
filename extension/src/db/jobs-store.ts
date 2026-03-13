import { getDB } from "./index";
import type { LocalJob } from "../types/job";

const EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 hours

export async function addJobs(jobs: Omit<LocalJob, "id" | "selected" | "importedAt" | "status">[]): Promise<{ imported: number; duplicates: number }> {
  const db = await getDB();
  let imported = 0;
  let duplicates = 0;

  for (const job of jobs) {
    // Check if already applied
    const applied = await db.get("appliedUrls", job.url);
    if (applied) {
      duplicates++;
      continue;
    }

    // Check if already in jobs store
    const existing = await db.getFromIndex("jobs", "url", job.url);
    if (existing) {
      duplicates++;
      continue;
    }

    const localJob: LocalJob = {
      ...job,
      id: crypto.randomUUID(),
      selected: true,
      importedAt: Date.now(),
      status: "pending",
    };

    await db.put("jobs", localJob);
    imported++;
  }

  return { imported, duplicates };
}

export async function getAllJobs(): Promise<LocalJob[]> {
  const db = await getDB();
  return db.getAll("jobs");
}

export async function getSelectedJobs(): Promise<LocalJob[]> {
  const db = await getDB();
  const all = await db.getAll("jobs");
  return all.filter((j) => j.selected && j.status === "pending");
}

export async function toggleJob(id: string): Promise<void> {
  const db = await getDB();
  const job = await db.get("jobs", id);
  if (job) {
    job.selected = !job.selected;
    await db.put("jobs", job);
  }
}

export async function removeJob(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("jobs", id);
}

export async function updateStatus(id: string, status: LocalJob["status"], failReason?: string): Promise<void> {
  const db = await getDB();
  const job = await db.get("jobs", id);
  if (job) {
    job.status = status;
    if (failReason) job.failReason = failReason;
    await db.put("jobs", job);
  }
}

export async function purgeExpired(): Promise<number> {
  const db = await getDB();
  const all = await db.getAll("jobs");
  const cutoff = Date.now() - EXPIRY_MS;
  let purged = 0;

  for (const job of all) {
    if (job.importedAt < cutoff && job.status !== "applying") {
      await db.delete("jobs", job.id);
      purged++;
    }
  }

  return purged;
}
