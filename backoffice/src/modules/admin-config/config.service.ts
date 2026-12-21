import type { AppConfig, Prisma } from "@prisma/client";
import { env } from "@/lib/env";
import type { PatchConfigInput } from "./config.schemas";
import { adminConfigRepository } from "./config.repository";

const PRICING_FIELDS = [
  "premiumMonthlyPriceEur",
  "premiumYearlyPriceEur",
  "premiumFamilyMonthlyPriceEur",
  "premiumFamilyYearlyPriceEur",
  "streakRepairPriceEur",
  "heartRefillPriceEur",
  "gemPack500PriceEur",
  "gemPack3000PriceEur",
  "gemPack7000PriceEur",
  "gemCostHeartRefill",
  "gemCostStreakFreeze",
  "gemCostDoubleXp",
] as const;

async function getOrCreateConfig(): Promise<AppConfig> {
  const existing = await adminConfigRepository.findSingleton();
  if (existing) return existing;
  return adminConfigRepository.upsertSingleton({ id: "singleton" });
}

export function pricing(config: AppConfig) {
  const out: Record<string, number> = {};
  for (const f of PRICING_FIELDS) out[f] = (config as any)[f];
  return out;
}

export async function getBackofficeConfig() {
  const c = await getOrCreateConfig();
  return {
    paymentsEnabled: c.paymentsEnabled,
    globalPremiumPromoActive: c.globalPremiumPromoActive,
    emailVerificationEnabled: c.emailVerificationEnabled,
    pricing: pricing(c),
    friends: {
      friendsEnabled: c.friendsEnabled,
      friendsBetaUserIds: c.friendsBetaUserIds,
      challengeRewardsEnabled: c.challengeRewardsEnabled,
      challengeWinGems: c.challengeWinGems,
      challengeCompleteGems: c.challengeCompleteGems,
      challengeRewardedPerWeek: c.challengeRewardedPerWeek,
      messagesPerDayFree: c.messagesPerDayFree,
      messagesPerDayPremium: c.messagesPerDayPremium,
    },
    updatedAt: c.updatedAt.toISOString(),
  };
}

const FRIENDS_TTL_MS = 10_000;
let friendsCache: AppConfig | null = null;
let friendsCacheAt = 0;
let friendsInflight: Promise<AppConfig> | null = null;

async function loadFriendsConfig(): Promise<AppConfig> {
  if (friendsCache && Date.now() - friendsCacheAt < FRIENDS_TTL_MS) return friendsCache;
  if (friendsInflight) return friendsInflight;
  friendsInflight = (async () => {
    try {
      const c = await getOrCreateConfig();
      friendsCache = c;
      friendsCacheAt = Date.now();
      return c;
    } finally {
      friendsInflight = null;
    }
  })();
  return friendsInflight;
}

export function invalidateFriendsConfig() {
  friendsCache = null;
  friendsCacheAt = 0;
}

function envFriendsEnabled(): boolean | null {
  const v = env().FRIENDS_ENABLED;
  if (v === undefined) return null;
  return v.toLowerCase() === "true" || v === "1";
}

export function isFriendsEnabled(userId: string | null, config: AppConfig): boolean {
  const forced = envFriendsEnabled();
  if (forced !== null) {
    if (!forced) return false;
    const beta = config.friendsBetaUserIds ?? [];
    return beta.length === 0 || (userId != null && beta.includes(userId));
  }
  if (!config.friendsEnabled) return false;
  const beta = config.friendsBetaUserIds ?? [];
  return beta.length === 0 || (userId != null && beta.includes(userId));
}

export async function getPublicConfig(userId?: string | null) {
  const c = await loadFriendsConfig();
  const user = userId ? await adminConfigRepository.findUserFriendsDisabledAt(userId) : null;
  return {
    paymentsEnabled: c.paymentsEnabled,
    emailVerificationEnabled: c.emailVerificationEnabled,
    pricing: pricing(c),
    updatedAt: c.updatedAt.toISOString(),
    friendsEnabled: isFriendsEnabled(userId ?? null, c) && user?.friendsDisabledAt == null,
  };
}

export async function patchConfig(input: PatchConfigInput) {
  await getOrCreateConfig();
  const data: Prisma.AppConfigUpdateInput = {};
  for (const [k, v] of Object.entries(input)) {
    if (v !== undefined) (data as any)[k] = v;
  }
  await adminConfigRepository.updateSingleton(data);
  invalidateFriendsConfig();
  return getBackofficeConfig();
}
