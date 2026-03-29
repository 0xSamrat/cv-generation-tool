import { NextRequest, NextResponse } from "next/server";
import { authGuard } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { UserProfile } from "@/models/user-profile";

/**
 * GET /api/user/apply-profile — returns the user's application profile
 */
export async function GET(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;

  try {
    await connectDB();
    const profile = await UserProfile.findOne({ userId: authResult.userId }).lean();

    if (!profile) {
      return NextResponse.json({ profile: null });
    }

    return NextResponse.json({ profile });
  } catch (error) {
    console.error("GET apply-profile error:", error);
    return NextResponse.json({ error: "Failed to fetch profile" }, { status: 500 });
  }
}

/**
 * PUT /api/user/apply-profile — create or update the user's application profile
 */
export async function PUT(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await req.json();

    const allowed = [
      "firstName", "lastName", "email", "countryCode", "phone",
      "city", "residenceCountry", "workCountries", "workAuthorized",
      "previouslyEmployed", "currentEmployer", "currentJobTitle",
    ];

    const update: Record<string, unknown> = {};
    for (const field of allowed) {
      if (field in body) {
        update[field] = body[field];
      }
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ error: "No valid fields" }, { status: 400 });
    }

    await connectDB();

    const profile = await UserProfile.findOneAndUpdate(
      { userId: authResult.userId },
      { $set: update, $setOnInsert: { userId: authResult.userId } },
      { upsert: true, new: true, lean: true }
    );

    return NextResponse.json({ profile });
  } catch (error) {
    console.error("PUT apply-profile error:", error);
    return NextResponse.json({ error: "Failed to save profile" }, { status: 500 });
  }
}
