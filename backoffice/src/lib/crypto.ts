import crypto from "node:crypto";
import argon2 from "argon2";

/** Hash a plaintext password with argon2id — identical to Fastify core/password.ts. */
export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

/** Verify a plaintext password against a stored argon2 hash. */
export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  return argon2.verify(hash, password).catch(() => false);
}

/** Opaque random refresh token, base64url like Fastify core/tokens.ts. */
export function generateRefreshToken(): string {
  return crypto.randomBytes(48).toString("base64url");
}

/** Only the SHA-256 hash is persisted. */
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

export function parseDurationToSeconds(ttl: string): number {
  const m = ttl.trim().match(/^(\d+)([smhd])$/i);
  if (!m) throw new Error(`Invalid TTL format: ${ttl}`);
  const n = parseInt(m[1], 10);
  const unit = m[2].toLowerCase();
  const mult = unit === "s" ? 1 : unit === "m" ? 60 : unit === "h" ? 3600 : 86400;
  return n * mult;
}
