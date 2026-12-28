import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_ADMIN_ACCESS_SECRET: z.string().min(32),
  JWT_ACCESS_SECRET: z.string().optional(),
  JWT_REFRESH_SECRET: z.string().optional(),
  ADMIN_ACCESS_TOKEN_TTL: z.string().default("15m"),
  ADMIN_REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(14),
  // Fastify uses CORS_ORIGINS; keep BACKOFFICE_CORS_ORIGINS as a compat alias.
  CORS_ORIGINS: z.string().optional(),
  BACKOFFICE_CORS_ORIGINS: z.string().optional(),
  MAX_HEARTS: z.coerce.number().int().positive().default(5),
  HEART_REGEN_MS: z.coerce.number().int().positive().optional(),
  HEART_REGEN_MINUTES: z.coerce.number().int().positive().default(240),
  EXPO_PUSH_URL: z.string().url().default("https://exp.host/--/api/v2/push/send"),
  BILLING_CURRENCY: z.string().default("EUR"),
  PAYMENTS_ENABLED: z.string().optional(),
  EMAIL_VERIFICATION_ENABLED: z.string().optional(),
  FRIENDS_ENABLED: z.string().optional(),
  REDIS_URL: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => {
        if (!v) return true;
        try {
          const url = new URL(v);
          return url.protocol === "redis:" || url.protocol === "rediss:";
        } catch {
          return false;
        }
      },
      "REDIS_URL must be a valid redis:// or rediss:// URL",
    ),
  NODE_ENV: z.string().optional(),
});

function parseCorsOrigins(value: string): string[] {
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function corsOriginsFrom(e: Env): string[] {
  const raw = e.CORS_ORIGINS ?? e.BACKOFFICE_CORS_ORIGINS;
  if (raw !== undefined) return parseCorsOrigins(raw);
  return parseCorsOrigins("http://localhost:3000,http://localhost:5500,http://127.0.0.1:5500,null");
}

function isLocalhostOrigin(origin: string): boolean {
  if (origin.toLowerCase() === "null") return true;
  try {
    const url = new URL(origin);
    const host = url.hostname.toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]";
  } catch {
    // Invalid origin format is rejected in production validation below.
    return false;
  }
}

function validateCorsForProduction(e: Env): string[] {
  const raw = e.CORS_ORIGINS ?? e.BACKOFFICE_CORS_ORIGINS;
  if (raw === undefined || raw.trim() === "") {
    return ["CORS_ORIGINS must be explicitly set in production (comma-separated allow-list)."];
  }

  const origins = parseCorsOrigins(raw);
  if (origins.length === 0) {
    return ["CORS_ORIGINS must not be empty in production."];
  }

  const problems: string[] = [];
  for (const origin of origins) {
    if (origin === "*") {
      problems.push("CORS_ORIGINS=* is forbidden in production — set an explicit allow-list.");
      continue;
    }
    if (isLocalhostOrigin(origin)) {
      problems.push("CORS_ORIGINS must not contain localhost or null in production.");
      continue;
    }
    try {
      const url = new URL(origin);
      if (url.protocol !== "https:" && url.protocol !== "http:") {
        problems.push("CORS_ORIGINS entries must be valid http/https origins in production.");
      }
    } catch {
      problems.push("CORS_ORIGINS contains an invalid origin in production.");
    }
  }
  return [...new Set(problems)];
}

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

export function env(): Env {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid environment: ${msg}`);
  }
  const e = parsed.data;
  if (e.NODE_ENV === "production") {
    const problems: string[] = [];
    if (/change-me|placeholder|secret/i.test(e.JWT_ADMIN_ACCESS_SECRET)) {
      problems.push("JWT_ADMIN_ACCESS_SECRET looks like a default/placeholder");
    }
    if (e.JWT_ADMIN_ACCESS_SECRET === e.JWT_ACCESS_SECRET || e.JWT_ADMIN_ACCESS_SECRET === e.JWT_REFRESH_SECRET) {
      problems.push("JWT_ADMIN_ACCESS_SECRET must differ from the mobile app secrets");
    }
    if (!e.REDIS_URL || e.REDIS_URL.trim() === "") {
      problems.push("REDIS_URL must be explicitly set in production (shared Redis required for multi-instance rate limiting).");
    }
    problems.push(...validateCorsForProduction(e));
    if (problems.length) throw new Error(`Invalid production environment: ${problems.join("; ")}`);
  }
  cached = e;
  return e;
}

export function corsOrigins(): string[] {
  return corsOriginsFrom(env());
}

export function isProd(): boolean {
  return env().NODE_ENV === "production";
}
