import { NextRequest, NextResponse } from "next/server";
import { authGuard } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { User } from "@/models/user";

/**
 * PATCH /api/user/cv — saves CvData as the user's baseCvData
 * Body: { cvData: CvData }
 */
export async function PATCH(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;

  const { userId } = authResult;

  if (userId === "dev-user" || userId === "api-key-user") {
    return NextResponse.json(
      { error: "CV save requires authentication" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const { cvData } = body;

    if (!cvData || !cvData.contact) {
      return NextResponse.json(
        { error: "Invalid CV data" },
        { status: 400 }
      );
    }

    await connectDB();
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { baseCvData: cvData } },
      { new: true }
    );

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PATCH /api/user/cv error:", error);
    return NextResponse.json(
      { error: "Failed to save CV data" },
      { status: 500 }
    );
  }
}
