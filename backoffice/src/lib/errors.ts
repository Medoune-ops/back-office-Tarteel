import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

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
    return NextResponse.json(
      { error: { code: e.code, message: e.message, ...(e.details !== undefined ? { details: e.details } : {}) } },
      { status: e.status, headers },
    );
  }

  const prismaMapped = mapPrismaError(e);
  if (prismaMapped) {
    if (prismaMapped.status >= 500) console.error("[backoffice] prisma error", e);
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

  console.error("[backoffice] unhandled error", e);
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
