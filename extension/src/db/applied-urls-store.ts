import { getDB } from "./index";
import type { AppliedRecord } from "../types/job";

export async function markApplied(url: string, applicationId?: string): Promise<void> {
  const db = await getDB();
  const record: AppliedRecord = {
    url,
    appliedAt: Date.now(),
    applicationId,
  };
  await db.put("appliedUrls", record);
}

export async function isApplied(url: string): Promise<boolean> {
  const db = await getDB();
  const record = await db.get("appliedUrls", url);
  return !!record;
}

export async function getAllApplied(): Promise<AppliedRecord[]> {
  const db = await getDB();
  return db.getAll("appliedUrls");
}
