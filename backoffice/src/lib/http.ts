import { NextRequest, NextResponse } from "next/server";
import { ZodSchema } from "zod";
import { corsOrigins } from "./env";
import { errorResponse, err } from "./errors";
import { bumpRequestCount } from "./request-count";
import { clientIp, rateLimit } from "./rate-limit";

type HandlerCtx = { req: NextRequest; params: Record<string, string> };
type Handler = (ctx: HandlerCtx) => Promise<NextResponse | Response>;

const GLOBAL_WINDOW_MS = 60_000;
const GLOBAL_MAX_REQUESTS = 300;

export function withApi(handler: Handler, opts?: { cors?: boolean }) {
  return async (req: NextRequest, context: { params: Promise<Record<string, string>> }) => {
    const origin = req.headers.get("origin");
    // Fire-and-forget daily request count (UTC). Excluded routes (/health,/ready) don't use withApi.
    void bumpRequestCount();
    try {
      const ip = clientIp(req);
      const globalLimit = await rateLimit(`global:${ip}`, GLOBAL_MAX_REQUESTS, GLOBAL_WINDOW_MS);
      const params = await context.params;
      const res = await handler({ req, params });
      const withHeaders = applyRateLimitHeaders(res, globalLimit.limit, globalLimit.remaining);
      return applyCors(req, withHeaders, opts?.cors !== false, origin);
    } catch (e) {
      return applyCors(req, errorResponse(e), opts?.cors !== false, origin);
    }
  };
}

function applyRateLimitHeaders(res: Response, limit: number, remaining: number): Response {
  const headers = new Headers(res.headers);
  headers.set("X-RateLimit-Limit", String(limit));
  headers.set("X-RateLimit-Remaining", String(Math.max(0, remaining)));
  return new NextResponse(res.body, { status: res.status, statusText: res.statusText, headers });
}

export function optionsCors() {
  return async (req: NextRequest) =>
    applyCors(req, new NextResponse(null, { status: 204 }), true, req.headers.get("origin"));
}

function applyCors(req: NextRequest, res: Response, enabled: boolean, origin: string | null): Response {
  if (!enabled) return res;
  const allowed = corsOrigins();
  const headers = new Headers(res.headers);
  const wildcard = allowed.includes("*");
  // No fallback origin: an origin that is not allowed simply gets no ACAO
  // header (same effective behavior as @fastify/cors with an allow-list).
  if (wildcard) {
    headers.set("Access-Control-Allow-Origin", "*");
  } else if (origin && allowed.includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Vary", "Origin");
  }
  if (req.method === "OPTIONS") {
    headers.set("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,DELETE,OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    headers.set("Access-Control-Max-Age", "86400");
  }
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "no-referrer");
  return new NextResponse(res.body, { status: res.status, statusText: res.statusText, headers });
}

export async function readJson<T>(req: NextRequest, schema: ZodSchema<T>): Promise<T> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw err(400, "VALIDATION_ERROR", "Invalid input", { body: "Invalid JSON" });
  }
  return schema.parse(body);
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function noContent() {
  return new NextResponse(null, { status: 204 });
}
