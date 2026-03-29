import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { authGuard } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { ApiKey } from "@/models/api-key";

const MAX_KEYS_PER_USER = 3;

// POST — generate a new API key
export async function POST(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;

  try {
    await connectDB();

    const existing = await ApiKey.countDocuments({ userId: authResult.userId });
    if (existing >= MAX_KEYS_PER_USER) {
      return NextResponse.json(
        { error: `Maximum ${MAX_KEYS_PER_USER} API keys allowed. Revoke an existing key first.` },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const label = (body.label as string)?.trim() || "Default";

    // Generate key: cvt_ + 32 random bytes as base64url
    const rawKey = "cvt_" + crypto.randomBytes(32).toString("base64url");
    const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");
    const keyPrefix = rawKey.slice(0, 14) + "...";

    const doc = await ApiKey.create({
      userId: authResult.userId,
      keyHash,
      keyPrefix,
      label,
    });

    return NextResponse.json({
      id: doc._id,
      key: rawKey, // Only time the raw key is returned
      prefix: keyPrefix,
      label,
      createdAt: doc.createdAt,
    });
  } catch (error) {
    console.error("API key generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate API key" },
      { status: 500 }
    );
  }
}

// GET — list user's API keys (never returns hash or raw key)
export async function GET(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;

  try {
    await connectDB();

    const keys = await ApiKey.find({ userId: authResult.userId })
      .select("keyPrefix label lastUsedAt createdAt")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(keys);
  } catch (error) {
    console.error("API key list error:", error);
    return NextResponse.json(
      { error: "Failed to fetch API keys" },
      { status: 500 }
    );
  }
}

// DELETE — revoke an API key
export async function DELETE(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { keyId } = await req.json();
    if (!keyId) {
      return NextResponse.json({ error: "keyId is required" }, { status: 400 });
    }

    await connectDB();

    const result = await ApiKey.findOneAndDelete({
      _id: keyId,
      userId: authResult.userId, // Ensures user can only delete their own keys
    });

    if (!result) {
      return NextResponse.json({ error: "API key not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("API key revoke error:", error);
    return NextResponse.json(
      { error: "Failed to revoke API key" },
      { status: 500 }
    );
  }
}
