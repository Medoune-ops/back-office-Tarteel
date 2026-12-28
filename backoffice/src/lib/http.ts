import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { ZodSchema } from "zod";
import { corsOrigins } from "./env";
import { errorResponse, err } from "./errors";
import { bumpRequestCount } from "./request-count";
import { clientIp, rateLimit } from "./rate-limit";
import { logError, logInfo, logWarn } from "./logger";

type HandlerCtx = { req: NextRequest; params: Record<string, string> };
type Handler = (ctx: HandlerCtx) => Promise<NextResponse | Response>;

const GLOBAL_WINDOW_MS = 60_000;
const GLOBAL_MAX_REQUESTS = 300;
const REQUEST_ID_PATTERN = /^[A-Za-z0-9._:-]{1,128}$/;

function resolveRequestId(req: NextRequest): string {
  const incoming = req.headers.get("x-request-id")?.trim();
  if (incoming && REQUEST_ID_PATTERN.test(incoming)) return incoming;
  return randomUUID();
}

function durationMs(start: number): number {
  const ms = Math.round(performance.now() - start);
  if (!Number.isFinite(ms) || ms < 0) return 0;
  return ms;
}

function withRequestIdHeader(res: Response, requestId: string): Response {
  const headers = new Headers(res.headers);
  headers.set("X-Request-Id", requestId);
  return new NextResponse(res.body, { status: res.status, statusText: res.statusText, headers });
}

function logRequestCompletion(fields: {
  requestId: string;
  method: string;
  route: string;
  status: number;
  durationMs: number;
}): void {
  const payload = {
    requestId: fields.requestId,
    method: fields.method,
    route: fields.route,
    status: fields.status,
    durationMs: fields.durationMs,
  };
  if (fields.status >= 500) {
    logError("api.request", payload);
    return;
  }
  if (fields.status >= 400) {
    logWarn("api.request", payload);
    return;
  }
  logInfo("api.request", payload);
}

export function withApi(handler: Handler, opts?: { cors?: boolean }) {
  return async (req: NextRequest, context: { params: Promise<Record<string, string>> }) => {
    const start = performance.now();
    const requestId = resolveRequestId(req);
    const origin = req.headers.get("origin");
    const method = req.method.toUpperCase();
    const route = req.nextUrl.pathname;

    // Fire-and-forget daily request count (UTC). Excluded routes (/health,/ready) don't use withApi.
    void bumpRequestCount();
    try {
      const ip = clientIp(req);
      const globalLimit = await rateLimit(`global:${ip}`, GLOBAL_MAX_REQUESTS, GLOBAL_WINDOW_MS);
      const params = await context.params;
      const res = await handler({ req, params });
      const withHeaders = applyRateLimitHeaders(res, globalLimit.limit, globalLimit.remaining);
      const response = applyCors(req, withRequestIdHeader(withHeaders, requestId), opts?.cors !== false, origin);
      logRequestCompletion({ requestId, method, route, status: response.status, durationMs: durationMs(start) });
      return response;
    } catch (e) {
      const response = applyCors(req, withRequestIdHeader(errorResponse(e), requestId), opts?.cors !== false, origin);
      logRequestCompletion({ requestId, method, route, status: response.status, durationMs: durationMs(start) });
      return response;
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
