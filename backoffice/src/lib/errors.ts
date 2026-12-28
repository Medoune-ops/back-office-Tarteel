import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { logError } from "./logger";

export type ErrorBody = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

/** Mirror of Fastify core/errors.ts — codes are part of the API contract. */
export class AppError extends Error {
  status: number;
  code: string;
  details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const CODE_STATUS: Record<string, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHENTICATED: 401,
  INVALID_CREDENTIALS: 401,
  TOKEN_EXPIRED: 401,
  TOKEN_REVOKED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  ADMIN_EMAIL_TAKEN: 409,
  ADMIN_ACCOUNT_DISABLED: 403,
  RATE_LIMITED: 429,
  SERVICE_UNAVAILABLE: 503,
  INTERNAL: 500,
};

export function err(status: number, code: string, message: string, details?: unknown) {
  return new AppError(status, code, message, details);
}

/** Build an error using Fastify's canonical status for a code. */
export function errCode(code: string, message: string, details?: unknown) {
  return new AppError(CODE_STATUS[code] ?? 500, code, message, details);
}

function mapPrismaError(e: unknown): AppError | null {
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    switch (e.code) {
      case "P2002":
        return new AppError(409, "CONFLICT", "Resource already exists");
      case "P2025":
        return new AppError(404, "NOT_FOUND", "Resource not found");
      case "P2003":
        return new AppError(400, "VALIDATION_ERROR", "Related resource does not exist");
      default:
        return null;
    }
  }
  if (
    e instanceof Prisma.PrismaClientInitializationError ||
    e instanceof Prisma.PrismaClientRustPanicError
  ) {
    return new AppError(503, "SERVICE_UNAVAILABLE", "Service temporarily unavailable");
  }
  return null;
}

function isRateLimitAppError(e: AppError): boolean {
  return e.status === 429 && e.code === "RATE_LIMITED";
}

function isRateLimitServiceUnavailable(e: AppError): boolean {
  // Rate-limit.ts already logs specific rate_limit.redis_unavailable events before throwing
  // this generic 503. Skip only that known case to avoid double logging while keeping
  // other 503 SERVICE_UNAVAILABLE AppErrors observable.
  return (
    e.status === 503 &&
    e.code === "SERVICE_UNAVAILABLE" &&
    e.message === "Rate limiting service temporarily unavailable"
  );
}

export function errorResponse(e: unknown): NextResponse<ErrorBody> {
  if (e instanceof AppError) {
    const headers = new Headers();
    if (e.status === 429) {
      const retryAfter = (e.details as { retryAfter?: unknown } | undefined)?.retryAfter;
      if (typeof retryAfter === "number" && Number.isFinite(retryAfter) && retryAfter > 0) {
        headers.set("Retry-After", String(Math.ceil(retryAfter)));
      }
      const limit = (e.details as { limit?: unknown } | undefined)?.limit;
      const remaining = (e.details as { remaining?: unknown } | undefined)?.remaining;
      if (typeof limit === "number" && Number.isFinite(limit)) headers.set("X-RateLimit-Limit", String(limit));
      if (typeof remaining === "number" && Number.isFinite(remaining)) headers.set("X-RateLimit-Remaining", String(Math.max(0, remaining)));
    }
    // 429 RATE_LIMITED and 503 rate-limit service unavailability are logged at source
    // (rate-limit.ts) with specific events; avoid double logging here.
    if (e.status >= 500 && !isRateLimitAppError(e) && !isRateLimitServiceUnavailable(e)) {
      logError("http.error", {
        code: e.code,
        status: e.status,
        errorName: e.name,
        errorMessage: "Application error",
      });
    }
    return NextResponse.json(
      { error: { code: e.code, message: e.message, ...(e.details !== undefined ? { details: e.details } : {}) } },
      { status: e.status, headers },
    );
  }

  const prismaMapped = mapPrismaError(e);
  if (prismaMapped) {
    if (prismaMapped.status >= 500) {
      logError("http.error", {
        code: prismaMapped.code,
        status: prismaMapped.status,
        errorName: e instanceof Error ? e.name : "PrismaError",
        errorMessage: "Database service error",
      });
    }
    return NextResponse.json(
      { error: { code: prismaMapped.code, message: prismaMapped.message } },
      { status: prismaMapped.status },
    );
  }

  if (e instanceof ZodError) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid input", details: e.flatten() } },
      { status: 400 },
    );
  }

  logError("http.error", {
    code: "INTERNAL",
    status: 500,
    errorName: e instanceof Error ? e.name : "UnknownError",
    errorMessage: "Unhandled error",
  });
  return NextResponse.json(
    {
      error: {
        code: "INTERNAL",
        message:
          process.env.NODE_ENV === "production"
            ? "Internal server error"
            : e instanceof Error
              ? e.message
              : String(e),
      },
    },
    { status: 500 },
  );
}

export function assertFound<T>(value: T | null | undefined, message = "Resource not found"): T {
  if (value == null) throw err(404, "NOT_FOUND", message);
  return value;
}
