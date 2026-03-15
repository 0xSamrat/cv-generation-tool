import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Public routes — no auth required
  const publicPaths = [
    "/",
    "/login",
    "/api/auth",
    "/api/docs",
    "/api/templates",
  ];
  if (publicPaths.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    return NextResponse.next();
  }

  // Check for Firebase ID token in __session cookie or Authorization header
  const sessionCookie = req.cookies.get("__session")?.value;
  const authHeader = req.headers.get("authorization");
  const hasToken = !!sessionCookie || authHeader?.startsWith("Bearer ");

  if (!hasToken) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/app/:path*", "/api/:path*", "/dashboard", "/dashboard/:path*", "/editor/:path*", "/settings", "/applications"],
};
