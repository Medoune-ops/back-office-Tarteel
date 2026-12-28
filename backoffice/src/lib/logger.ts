type LogLevel = "info" | "warn" | "error";

const ALLOWED_LOG_FIELDS = [
  "requestId",
  "method",
  "route",
  "status",
  "durationMs",
  "code",
  "eventDetail",
  "scope",
  "kind",
  "reason",
  "limit",
  "remaining",
  "retryAfter",
  "errorName",
  "errorCode",
  "errorStatus",
  "errorMessage",
] as const;

type AllowedLogField = (typeof ALLOWED_LOG_FIELDS)[number];
type LogScalar = string | number | boolean | null;
export type LogFields = Partial<Record<AllowedLogField, LogScalar>>;

export type SafeErrorMeta = {
  errorName: string;
  errorCode?: string;
  errorStatus?: number;
  errorMessage: string;
};

function isLogScalar(value: unknown): value is LogScalar {
  return (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  );
}

function sanitizeFields(fields?: LogFields): Partial<Record<AllowedLogField, LogScalar>> {
  if (!fields || typeof fields !== "object" || Array.isArray(fields)) return {};

  const safe: Partial<Record<AllowedLogField, LogScalar>> = {};
  for (const key of ALLOWED_LOG_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(fields, key)) continue;
    const value = (fields as Record<string, unknown>)[key];
    if (isLogScalar(value)) {
      safe[key] = value;
    }
  }
  return safe;
}

function emit(level: LogLevel, event: string, fields?: LogFields): void {
  const entry: Record<string, unknown> = {
    level,
    timestamp: new Date().toISOString(),
    event,
    ...sanitizeFields(fields),
  };

  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
    return;
  }
  if (level === "warn") {
    console.warn(line);
    return;
  }
  console.log(line);
}

export function logInfo(event: string, fields?: LogFields): void {
  emit("info", event, fields);
}

export function logWarn(event: string, fields?: LogFields): void {
  emit("warn", event, fields);
}

export function logError(event: string, fields?: LogFields): void {
  emit("error", event, fields);
}

function isSafeCode(value: unknown): value is string {
  return typeof value === "string" && /^[A-Z0-9_]{2,64}$/.test(value);
}

function isSafeStatus(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 100 && value <= 599;
}

function safeMessage(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.replace(/[\r\n\t]+/g, " ").trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, 200);
}

/**
 * Extracts safe, controlled error metadata for logs.
 * Never returns stack traces, raw Prisma metadata, request/response objects,
 * secrets, tokens, headers, or DB/Redis connection details.
 */
export function getSafeErrorMeta(error: unknown): SafeErrorMeta {
  if (error && typeof error === "object") {
    const e = error as Record<string, unknown>;
    const errorName =
      typeof e.name === "string" && e.name.trim() ? e.name.trim().slice(0, 80) : "Error";
    const errorCode = isSafeCode(e.code) ? e.code : undefined;
    const errorStatus = isSafeStatus(e.status) ? e.status : undefined;

    // Prefer controlled AppError-style message; otherwise use a generic message.
    const isAppError = errorName === "AppError" || errorCode !== undefined || errorStatus !== undefined;
    const errorMessage = isAppError
      ? safeMessage(e.message, "Application error")
      : "Unexpected error";

    return {
      errorName,
      ...(errorCode ? { errorCode } : {}),
      ...(errorStatus ? { errorStatus } : {}),
      errorMessage,
    };
  }

  return {
    errorName: "UnknownError",
    errorMessage: "Unexpected error",
  };
}
