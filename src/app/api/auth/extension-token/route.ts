import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import jwt from "jsonwebtoken";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const session = await auth();

  if (!session?.user?.id) {
    // Not logged in — redirect to login page with callback
    const loginUrl = new URL("/login", req.nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", req.nextUrl.toString());
    return NextResponse.redirect(loginUrl);
  }

  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "Server not configured" },
      { status: 500 }
    );
  }

  // Mint a JWT for the extension
  const token = jwt.sign(
    { userId: session.user.id },
    secret,
    { expiresIn: "30d" }
  );

  const redirect = req.nextUrl.searchParams.get("redirect");

  if (redirect === "true") {
    // For chrome.identity.launchWebAuthFlow — redirect with token in URL
    const redirectUrl = new URL(
      `https://${req.nextUrl.searchParams.get("extensionId") || "extension"}.chromiumapp.org/`
    );
    redirectUrl.searchParams.set("token", token);
    return NextResponse.redirect(redirectUrl);
  }

  // Direct API call — return JSON
  return NextResponse.json({ token });
}
