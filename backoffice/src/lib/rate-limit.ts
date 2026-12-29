import { isIP } from "node:net";

import { err } from "./errors";
import { logError, logWarn } from "./logger";

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();
const MAX_MEMORY_BUCKETS = 10_000;
let lastMemoryCleanup = 0;

type RedisLike = {
  incr(key: string): Promise<number>;
  pExpire(key: string, ms: number): Promise<unknown>;
  pTtl(key: string): Promise<number>;
  sendCommand?(args: string[]): Promise<unknown>;
  eval?(script: string, options: { keys: string[]; arguments: string[] }): Promise<unknown>;
  quit?(): Promise<unknown>;
  disconnect?(): Promise<unknown>;
  isOpen?: boolean;
};

let redisClientPromise: Promise<RedisLike | null> | null = null;

function isProd(): boolean {
  return process.env.NODE_ENV === "production";
}

function shouldUseRedis(): boolean {
  return Boolean(process.env.REDIS_URL);
}

async function createRedisClient(): Promise<RedisLike | null> {
  const url = process.env.REDIS_URL;
  if (!url) return null;
  try {
    const mod = await import("redis");
    const client = mod.createClient({ url });
    // Prevent unhandled error events from crashing the process; availability is handled per request.
    client.on("error", () => {});
    await client.connect();
    return client as unknown as RedisLike;
  } catch {
    return null;
  }
}

async function getRedisClient(): Promise<{ client: RedisLike; promise: Promise<RedisLike | null> } | null> {
  const promise = redisClientPromise ?? (redisClientPromise = createRedisClient().catch(() => null));
  const client = await promise;
  if (client) return { client, promise };
  // Allow retry on next call when connection was not available yet.
  if (redisClientPromise === promise) redisClientPromise = null;
  return null;
}

function invalidateRedisClient(failedClient: RedisLike | null, failedPromise: Promise<RedisLike | null> | null) {
  // Only invalidate the same client/promise to avoid dropping a newer healthy connection.
  if (failedPromise && redisClientPromise !== failedPromise) return;
  redisClientPromise = null;
  if (!failedClient) return;
  // Best-effort close; do not await (the current request must fail closed with 503).
  try {
    const close = failedClient.disconnect ?? failedClient.quit;
    if (close) void Promise.resolve(close.call(failedClient)).catch(() => {});
  } catch {
    // Ignore close errors; client is already considered unusable.
  }
}

function cleanupMemoryBuckets(now: number) {
  if (now - lastMemoryCleanup < 60_000 && buckets.size <= MAX_MEMORY_BUCKETS) return;
  lastMemoryCleanup = now;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
  if (buckets.size <= MAX_MEMORY_BUCKETS) return;
  // Deterministic bounded fallback: drop oldest-reset entries first.
  const entries = [...buckets.entries()].sort((a, b) => a[1].resetAt - b[1].resetAt);
  const toDrop = buckets.size - MAX_MEMORY_BUCKETS;
  for (let i = 0; i < toDrop; i++) buckets.delete(entries[i][0]);
}

function consumeRateLimitMemory(
  key: string,
  limit: number,
  windowMs: number,
): { remaining: number; resetAt: number; limit: number } | { limited: true; retryAfter: number; resetAt: number; limit: number } {
  const now = Date.now();
  cleanupMemoryBuckets(now);
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const bucket = { count: 1, resetAt: now + windowMs };
    buckets.set(key, bucket);
    return { remaining: Math.max(0, limit - 1), resetAt: bucket.resetAt, limit };
  }
  if (existing.count >= limit) {
    return { limited: true, retryAfter: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)), resetAt: existing.resetAt, limit };
  }
  existing.count += 1;
  return { remaining: Math.max(0, limit - existing.count), resetAt: existing.resetAt, limit };
}

const RATE_LIMIT_LUA = `
local current = redis.call('INCR', KEYS[1])
if current == 1 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
end
local ttl = redis.call('PTTL', KEYS[1])
return {current, ttl}
`;

function asFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "bigint") {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

async function consumeRateLimitRedis(
  key: string,
  limit: number,
  windowMs: number,
): Promise<{ remaining: number; resetAt: number; limit: number } | { limited: true; retryAfter: number; resetAt: number; limit: number }> {
  const redisState = await getRedisClient();
  if (!redisState) {
    logError("rate_limit.redis_unavailable", {
      kind: "redis",
      reason: "unavailable",
      code: "SERVICE_UNAVAILABLE",
    });
    throw err(503, "SERVICE_UNAVAILABLE", "Rate limiting service temporarily unavailable");
  }
  const { client: redis, promise: clientPromise } = redisState;

  const now = Date.now();
  const bucketKey = `rl:${key}:${Math.floor(now / windowMs)}`;
  try {
    if (typeof redis.eval !== "function") {
      throw new Error("redis eval unavailable");
    }
    const raw = await redis.eval(RATE_LIMIT_LUA, {
      keys: [bucketKey],
      arguments: [String(windowMs)],
    });

    const pair = Array.isArray(raw) ? raw : null;
    const count = pair ? asFiniteNumber(pair[0]) : null;
    const ttlMs = pair ? asFiniteNumber(pair[1]) : null;
    if (count === null || ttlMs === null) {
      throw new Error("invalid redis rate limit response");
    }

    const resetAt = now + (ttlMs > 0 ? ttlMs : windowMs);
    if (count > limit) {
      return { limited: true, retryAfter: Math.max(1, Math.ceil((resetAt - now) / 1000)), resetAt, limit };
    }
    return { remaining: Math.max(0, limit - count), resetAt, limit };
  } catch {
    // Do not replay INCR: result is uncertain. Fail closed for this request and
    // allow a fresh Redis connection attempt for subsequent requests.
    invalidateRedisClient(redis, clientPromise);
    logError("rate_limit.redis_unavailable", {
      kind: "redis",
      reason: "command_failed",
      code: "SERVICE_UNAVAILABLE",
    });
    throw err(503, "SERVICE_UNAVAILABLE", "Rate limiting service temporarily unavailable");
  }
}

export type RateLimitResult = { remaining: number; resetAt: number; limit: number };

export const ADMIN_RATE_LIMITS = {
  // Auth (IP-keyed, pre-auth; used by route handlers)
  login: { limit: 20, windowMs: 60_000, scope: "auth:login:ip" },
  refresh: { limit: 60, windowMs: 60_000, scope: "auth:refresh:ip" },

  // Sensitive admin actions (post-auth, keyed by adminUserId unless noted)
  logout: { limit: 30, windowMs: 15 * 60_000, scope: "auth:logout:ip" },
  changePassword: { limit: 5, windowMs: 15 * 60_000, scope: "auth:change-password:admin" },
  teamAdmin: { limit: 10, windowMs: 10 * 60_000, scope: "auth:team-admin:admin" },
  userBan: { limit: 30, windowMs: 10 * 60_000, scope: "users:ban:admin" },
  grantsUnit: { limit: 60, windowMs: 10 * 60_000, scope: "users:grants:admin" },
  grantsBulk: { limit: 5, windowMs: 30 * 60_000, scope: "users:grants-bulk:admin" },
  moderation: { limit: 60, windowMs: 10 * 60_000, scope: "moderation:admin" },
  broadcast: { limit: 5, windowMs: 30 * 60_000, scope: "notifications:broadcast:admin" },
  config: { limit: 20, windowMs: 10 * 60_000, scope: "config:admin" },
  supportReply: { limit: 60, windowMs: 10 * 60_000, scope: "support:reply:admin" },
  contentPublish: { limit: 30, windowMs: 10 * 60_000, scope: "content:publish:admin" },
} as const;

export async function rateLimitAdminAction(
  action: keyof typeof ADMIN_RATE_LIMITS,
  adminUserId: string,
): Promise<RateLimitResult> {
  const cfg = ADMIN_RATE_LIMITS[action];
  return rateLimit(`${cfg.scope}:${adminUserId}`, cfg.limit, cfg.windowMs);
}

/** Shared rate limit: Redis when REDIS_URL is configured; memory only in non-production. */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  const useRedis = shouldUseRedis();
  const result = useRedis
    ? await consumeRateLimitRedis(key, limit, windowMs)
    : isProd()
      ? (() => {
          logError("rate_limit.redis_unavailable", {
            kind: "redis",
            reason: "missing_redis",
            code: "SERVICE_UNAVAILABLE",
          });
          throw err(503, "SERVICE_UNAVAILABLE", "Rate limiting service temporarily unavailable");
        })()
      : consumeRateLimitMemory(key, limit, windowMs);

  if ("limited" in result) {
    logWarn("rate_limit.blocked", {
      kind: "rate_limit",
      code: "RATE_LIMITED",
      limit: result.limit,
      remaining: 0,
      retryAfter: result.retryAfter,
    });
    throw err(429, "RATE_LIMITED", `Too many requests. Retry in ${result.retryAfter}s`, {
      retryAfter: result.retryAfter,
      limit: result.limit,
      remaining: 0,
      resetAt: result.resetAt,
    });
  }
  return result;
}

function normalizeIpCandidate(value: string): string | null {
  if (!value) return null;
  // Strip optional brackets for IPv6 literals, e.g. "[::1]".
  const unbracketed = value.startsWith("[") && value.endsWith("]") ? value.slice(1, -1) : value;
  // Accept plain IPv4/IPv6 literals only (no ports, no arbitrary strings).
  return isIP(unbracketed) !== 0 ? unbracketed : null;
}

/**
 * Client IP for direct Vercel deployment.
 * Vercel overwrites X-Forwarded-For before forwarding to Functions, so the
 * left-most value is the originating client IP. We still validate it strictly
 * and fall back to a safe constant when no valid IP is present.
 */
export function clientIp(req: Request): string {
  const xf = req.headers.get("x-forwarded-for");
  if (xf) {
    const first = xf.split(",")[0]?.trim() ?? "";
    const ip = normalizeIpCandidate(first);
    if (ip) return ip;
  }
  return "unknown";
}
