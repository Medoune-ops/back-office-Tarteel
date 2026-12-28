import { NextRequest, NextResponse } from "next/server";

/**
 * Security headers only.
 *
 * Global rate limiting is intentionally NOT handled here: this middleware runs on
 * the Next.js edge runtime, while the Redis-backed rate limiter relies on a Node
 * TCP client. In production, global rate limiting is enforced by the centralized
 * Node runtime rate limiter (withApi/lib/rate-limit.ts). In development, in-memory
 * limiting remains available there.
 */
export function middleware(_req: NextRequest) {
  const res = NextResponse.next();
  const h = res.headers;
  h.set("X-Content-Type-Options", "nosniff");
  h.set("X-Frame-Options", "DENY");
  h.set("Referrer-Policy", "no-referrer");
  if (process.env.NODE_ENV === "production") {
    h.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  return res;
}

export const config = {
  matcher: ["/backoffice/:path*", "/config", "/health", "/ready"],
};
