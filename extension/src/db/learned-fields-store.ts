import { getDB } from "./index";

export interface LearnedField {
  fieldKey: string;     // normalized label/name key (e.g. "first name", "work authorization")
  value: string;        // the value user entered
  updatedAt: number;    // timestamp
  usageCount: number;   // how many times this was used
}

/**
 * Normalize a field label into a consistent key.
 * "First Name *", "First name:", "FIRST NAME" → "first name"
 */
function normalizeKey(label: string): string {
  return label
    .toLowerCase()
    .replace(/[*:()]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Save a user-entered value for a field label.
 */
export async function saveLearnedField(label: string, value: string): Promise<void> {
  if (!label || !value || !value.trim()) return;

  const fieldKey = normalizeKey(label);
  if (!fieldKey) return;

  const db = await getDB();
  const existing = await db.get("learnedFields", fieldKey);

  await db.put("learnedFields", {
    fieldKey,
    value: value.trim(),
    updatedAt: Date.now(),
    usageCount: (existing?.usageCount || 0) + 1,
  });
}

/**
 * Get saved value for a field label.
 */
export async function getLearnedValue(label: string): Promise<string | null> {
  if (!label) return null;
  const fieldKey = normalizeKey(label);
  if (!fieldKey) return null;

  const db = await getDB();
  const record = await db.get("learnedFields", fieldKey);
  return record?.value || null;
}

/**
 * Get all learned fields as a map of normalizedKey → value.
 */
export async function getAllLearnedFields(): Promise<Record<string, string>> {
  const db = await getDB();
  const all = await db.getAll("learnedFields");
  const map: Record<string, string> = {};
  for (const f of all) {
    map[f.fieldKey] = f.value;
  }
  return map;
}

/**
 * Bulk save multiple field entries.
 */
export async function saveLearnedFields(entries: Array<{ label: string; value: string }>): Promise<void> {
  const db = await getDB();
  const tx = db.transaction("learnedFields", "readwrite");
  for (const { label, value } of entries) {
    if (!label || !value || !value.trim()) continue;
    const fieldKey = normalizeKey(label);
    if (!fieldKey) continue;
    const existing = await tx.store.get(fieldKey);
    await tx.store.put({
      fieldKey,
      value: value.trim(),
      updatedAt: Date.now(),
      usageCount: (existing?.usageCount || 0) + 1,
    });
  }
  await tx.done;
}

/**
 * Clear all learned fields.
 */
export async function clearLearnedFields(): Promise<void> {
  const db = await getDB();
  await db.clear("learnedFields");
}
