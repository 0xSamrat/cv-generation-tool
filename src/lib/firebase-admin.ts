import admin from "firebase-admin";
import path from "path";
import fs from "fs";

function getServiceAccount(): admin.ServiceAccount {
  // Option 1: File path (local dev)
  if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
    const filePath = path.resolve(process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw);
  }

  // Option 2: JSON string in env var (Vercel/production)
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  }

  throw new Error(
    "Firebase Admin SDK not configured. Set FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT."
  );
}

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(getServiceAccount()),
  });
}

export const adminAuth = admin.auth();
