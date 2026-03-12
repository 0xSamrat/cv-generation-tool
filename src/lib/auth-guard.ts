import { NextRequest, NextResponse } from "next/server";
import { auth } from "./auth";
import { connectDB } from "./db";
import { User } from "@/models/user";
import jwt from "jsonwebtoken";

interface AuthResult {
  userId: string;
}

/**
 * Unified auth guard for API routes.
 *
 * Checks authentication in this order:
 * 1. NextAuth session cookie (web app)
 * 2. Authorization: Bearer <jwt> header (extension)
 * 3. Legacy X-API-Key header (backward compat)
 * 4. If NEXTAUTH_SECRET is not set, allows unauthenticated access (dev mode)
 *
 * Returns { userId } on success, or a NextResponse error on failure.
 */
export async function authGuard(
  req: NextRequest
): Promise<AuthResult | NextResponse> {
  // Dev mode: if no NEXTAUTH_SECRET, allow unauthenticated access
  if (!process.env.NEXTAUTH_SECRET || process.env.NEXTAUTH_SECRET === "your-secret-key-change-this") {
    return { userId: "dev-user" };
  }

  // 1. Check NextAuth session (cookie-based, for web app)
  const session = await auth();
  if (session?.user?.id) {
    return { userId: session.user.id };
  }

  // 2. Check Bearer token (for extension)
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    try {
      const decoded = jwt.verify(token, process.env.NEXTAUTH_SECRET!) as {
        userId: string;
      };
      if (decoded.userId) {
        return { userId: decoded.userId };
      }
    } catch {
      // Invalid token — fall through
    }
  }

  // 3. Legacy X-API-Key (backward compat)
  const apiKey = process.env.CV_API_KEY;
  if (apiKey) {
    const provided = req.headers.get("x-api-key");
    if (provided === apiKey) {
      // API key users don't have a userId — use a placeholder
      return { userId: "api-key-user" };
    }
  }

  return NextResponse.json(
    { error: "Authentication required. Sign in or provide a valid token." },
    { status: 401 }
  );
}

/**
 * Helper: get the full User document for the authenticated user.
 * Call after authGuard succeeds.
 */
export async function getAuthenticatedUser(userId: string) {
  if (userId === "dev-user" || userId === "api-key-user") {
    return null;
  }
  await connectDB();
  return User.findById(userId);
}
