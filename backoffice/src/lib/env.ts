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
  NODE_ENV: z.string().optional(),
});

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
    if (corsOriginsFrom(e).includes("*")) {
      problems.push("CORS_ORIGINS=* is forbidden in production — set an explicit allow-list");
    }
    if (problems.length) throw new Error(`Invalid production environment: ${problems.join("; ")}`);
  }
  cached = e;
  return e;
}

function corsOriginsFrom(e: Env): string[] {
  return (
    e.CORS_ORIGINS ??
    e.BACKOFFICE_CORS_ORIGINS ??
    "http://localhost:3000,http://localhost:5500,http://127.0.0.1:5500,null"
  )
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function corsOrigins(): string[] {
  return corsOriginsFrom(env());
}

export function isProd(): boolean {
  return env().NODE_ENV === "production";
}
