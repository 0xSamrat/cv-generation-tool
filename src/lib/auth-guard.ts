import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { adminAuth } from "./firebase-admin";
import { syncFirebaseUser } from "./user-sync";
import { connectDB } from "./db";
import { User } from "@/models/user";
import { ApiKey } from "@/models/api-key";

interface AuthResult {
  userId: string;
}

export async function authGuard(
  req: NextRequest
): Promise<AuthResult | NextResponse> {
  let token: string | null = null;

  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    token = authHeader.slice(7);
  }

  if (!token) {
    token = req.cookies.get("__session")?.value || null;
  }

  // API key authentication (cvt_ prefix)
  if (token?.startsWith("cvt_")) {
    try {
      await connectDB();
      const keyHash = crypto.createHash("sha256").update(token).digest("hex");
      const apiKey = await ApiKey.findOne({ keyHash });
      if (!apiKey) {
        return NextResponse.json(
          { error: "Invalid API key." },
          { status: 401 }
        );
      }
      // Update lastUsedAt (fire-and-forget)
      ApiKey.updateOne({ _id: apiKey._id }, { lastUsedAt: new Date() }).catch(() => {});
      return { userId: apiKey.userId.toString() };
    } catch {
      return NextResponse.json(
        { error: "API key verification failed." },
        { status: 500 }
      );
    }
  }

  // Firebase token authentication
  if (token) {
    let decoded;
    try {
      decoded = await adminAuth.verifyIdToken(token);
    } catch {
      // Invalid or expired token
    }

    if (decoded) {
      try {
        const userId = await syncFirebaseUser(decoded);
        return { userId };
      } catch {
        return NextResponse.json(
          { error: "Internal server error during authentication." },
          { status: 500 }
        );
      }
    }
  }

  return NextResponse.json(
    { error: "Authentication required." },
    { status: 401 }
  );
}

export async function getAuthenticatedUser(userId: string) {
  await connectDB();
  return User.findById(userId);
}
