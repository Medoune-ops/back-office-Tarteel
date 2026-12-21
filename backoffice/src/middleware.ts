import { NextRequest, NextResponse } from "next/server";

/** Mirror Fastify app.ts: global rate limit + security headers. */
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 300;
const buckets = new Map<string, { count: number; resetAt: number }>();

export function middleware(req: NextRequest) {
  const res = NextResponse.next();
  const h = res.headers;
  h.set("X-Content-Type-Options", "nosniff");
  h.set("X-Frame-Options", "DENY");
  h.set("Referrer-Policy", "no-referrer");
  if (process.env.NODE_ENV === "production") {
    h.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  h.set("X-RateLimit-Limit", String(MAX_REQUESTS));

  const key = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + WINDOW_MS };
    buckets.set(key, bucket);
  }
  bucket.count++;
  h.set("X-RateLimit-Remaining", String(Math.max(0, MAX_REQUESTS - bucket.count)));
  if (bucket.count > MAX_REQUESTS) {
    const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: `Too many requests. Retry in ${retryAfter}s`, details: { retryAfter } } },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }
  return res;
}

export const config = {
  matcher: ["/backoffice/:path*", "/config", "/health", "/ready"],
};
