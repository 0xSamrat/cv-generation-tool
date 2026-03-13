import { openDB, type IDBPDatabase } from "idb";

const DB_NAME = "cv-tool-jobs";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase> | null = null;

export function getDB(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Jobs store — pending jobs to apply to
        if (!db.objectStoreNames.contains("jobs")) {
          const jobStore = db.createObjectStore("jobs", { keyPath: "id" });
          jobStore.createIndex("url", "url", { unique: true });
          jobStore.createIndex("importedAt", "importedAt");
          jobStore.createIndex("status", "status");
        }

        // Applied URLs store — permanent dedup ledger
        if (!db.objectStoreNames.contains("appliedUrls")) {
          db.createObjectStore("appliedUrls", { keyPath: "url" });
        }
      },
    });
  }
  return dbPromise;
}
