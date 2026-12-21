import { err } from "./errors";

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

type RedisLike = {
  incr(key: string): Promise<number>;
  pExpire(key: string, ms: number): Promise<unknown>;
  pTtl(key: string): Promise<number>;
};

let redisClient: RedisLike | null | undefined;

async function getRedis(): Promise<RedisLike | null> {
  if (redisClient !== undefined) return redisClient;
  const url = process.env.REDIS_URL;
  if (!url) {
    redisClient = null;
    return null;
  }
  try {
    // Redis is optional at runtime (used only when REDIS_URL is set).
    const mod = await import("redis");
    const client = mod.createClient({ url });
    client.on("error", () => {});
    await client.connect();
    redisClient = client as unknown as RedisLike;
    return redisClient;
  } catch {
    redisClient = null;
    return null;
  }
}

async function consumeRateLimitRedis(key: string, limit: number, windowMs: number): Promise<{ remaining: number; resetAt: number } | { limited: true; retryAfter: number }> {
  const redis = await getRedis();
  if (!redis) return consumeRateLimitMemory(key, limit, windowMs);
  const now = Date.now();
  const bucketKey = `rl:${key}:${Math.floor(now / windowMs)}`;
  const count = await redis.incr(bucketKey);
  if (count === 1) await redis.pExpire(bucketKey, windowMs);
  const ttl = await redis.pTtl(bucketKey);
  const resetAt = now + (ttl > 0 ? ttl : windowMs);
  if (count > limit) {
    return { limited: true, retryAfter: Math.max(1, Math.ceil((resetAt - now) / 1000)) };
  }
  return { remaining: Math.max(0, limit - count), resetAt };
}

function consumeRateLimitMemory(key: string, limit: number, windowMs: number): { remaining: number; resetAt: number } | { limited: true; retryAfter: number } {
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const bucket = { count: 1, resetAt: now + windowMs };
    buckets.set(key, bucket);
    return { remaining: limit - 1, resetAt: bucket.resetAt };
  }
  if (existing.count >= limit) {
    return { limited: true, retryAfter: Math.ceil((existing.resetAt - now) / 1000) };
  }
  existing.count += 1;
  return { remaining: limit - existing.count, resetAt: existing.resetAt };
}

/** Shared rate limit: Redis when REDIS_URL+redis package available, else in-memory. */
export async function rateLimit(key: string, limit: number, windowMs: number) {
  const result = process.env.REDIS_URL ? await consumeRateLimitRedis(key, limit, windowMs) : consumeRateLimitMemory(key, limit, windowMs);
  if ("limited" in result) {
    throw err(429, "RATE_LIMITED", `Too many requests. Retry in ${result.retryAfter}s`, { retryAfter: result.retryAfter });
  }
  return result;
}

export function clientIp(req: Request): string {
  const xf = req.headers.get("x-forwarded-for");
  if (xf) return xf.split(",")[0].trim();
  return "unknown";
}
