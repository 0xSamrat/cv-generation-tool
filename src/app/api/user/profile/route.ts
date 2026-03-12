import { NextRequest, NextResponse } from "next/server";
import { authGuard, getAuthenticatedUser } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { User } from "@/models/user";

/**
 * GET /api/user/profile — returns the authenticated user's profile + baseCvData
 */
export async function GET(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;

  const { userId } = authResult;

  try {
    await connectDB();
    const user = await getAuthenticatedUser(userId);

    if (!user) {
      // dev-user or api-key-user — return a minimal profile
      return NextResponse.json({
        userId,
        email: "",
        name: "",
        onboardingComplete: false,
        baseCvData: null,
      });
    }

    return NextResponse.json({
      userId: user._id.toString(),
      email: user.email,
      name: user.name,
      image: user.image,
      targetRole: user.targetRole,
      workAuthorization: user.workAuthorization,
      yearsOfExperience: user.yearsOfExperience,
      salaryExpectation: user.salaryExpectation,
      baseCvData: user.baseCvData,
      preferredTemplateId: user.preferredTemplateId,
      preferredAccentColor: user.preferredAccentColor,
      knownFields: Object.fromEntries(user.knownFields || new Map()),
      onboardingComplete: user.onboardingComplete,
    });
  } catch (error) {
    console.error("GET /api/user/profile error:", error);
    return NextResponse.json(
      { error: "Failed to fetch profile" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/user/profile — updates profile fields
 * Body: partial user fields (targetRole, workAuthorization, knownFields, etc.)
 */
export async function PATCH(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;

  const { userId } = authResult;

  if (userId === "dev-user" || userId === "api-key-user") {
    return NextResponse.json(
      { error: "Profile updates require authentication" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();

    // Only allow updating specific fields
    const allowedFields = [
      "name",
      "targetRole",
      "workAuthorization",
      "yearsOfExperience",
      "salaryExpectation",
      "preferredTemplateId",
      "preferredAccentColor",
      "onboardingComplete",
    ];

    const update: Record<string, unknown> = {};
    for (const field of allowedFields) {
      if (field in body) {
        update[field] = body[field];
      }
    }

    // Handle knownFields separately (merge, don't replace)
    if (body.knownFields && typeof body.knownFields === "object") {
      for (const [key, value] of Object.entries(body.knownFields)) {
        update[`knownFields.${key}`] = value;
      }
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json(
        { error: "No valid fields to update" },
        { status: 400 }
      );
    }

    await connectDB();
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: update },
      { new: true }
    );

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PATCH /api/user/profile error:", error);
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  }
}
