import { NextRequest, NextResponse } from "next/server";

/**
 * Validates the API key from the X-API-Key header.
 * Returns null if valid, or a NextResponse error if invalid.
 *
 * Skips auth if:
 * - CV_API_KEY env var is not set (auth disabled)
 * - Request comes from same-origin (has Referer or Origin matching the host)
 */
export function validateApiKey(req: NextRequest): NextResponse | null {
  const apiKey = process.env.CV_API_KEY;

  // If no API key configured, auth is disabled
  if (!apiKey) return null;

  // Allow same-origin browser requests (frontend)
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin && host && origin.includes(host)) {
    return null;
  }

  // Check X-API-Key header
  const provided = req.headers.get("x-api-key");
  if (provided === apiKey) {
    return null;
  }

  return NextResponse.json(
    { error: "Invalid or missing API key. Pass it via the X-API-Key header." },
    { status: 401 }
  );
}
