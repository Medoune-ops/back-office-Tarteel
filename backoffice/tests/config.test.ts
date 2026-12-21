import { describe, it, expect, vi, beforeEach } from "vitest";

const prismaMock = vi.hoisted(() => ({
  appConfig: { findUnique: vi.fn(), upsert: vi.fn(), update: vi.fn() },
  user: { findUnique: vi.fn() },
}));

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { patchConfigSchema } from "@/modules/admin-config/config.schemas";
import { patchConfig, getPublicConfig, invalidateFriendsConfig } from "@/modules/admin-config/config.service";

function makeConfig(overrides: Record<string, unknown> = {}) {
  return {
    id: "singleton",
    paymentsEnabled: false,
    globalPremiumPromoActive: false,
    emailVerificationEnabled: false,
    friendsEnabled: true,
    friendsBetaUserIds: [],
    challengeRewardsEnabled: true,
    challengeWinGems: 10,
    challengeCompleteGems: 5,
    challengeRewardedPerWeek: 3,
    messagesPerDayFree: 5,
    messagesPerDayPremium: 50,
    premiumMonthlyPriceEur: 4.99,
    premiumYearlyPriceEur: 39.99,
    premiumFamilyMonthlyPriceEur: 7.99,
    premiumFamilyYearlyPriceEur: 69.99,
    streakRepairPriceEur: 1.99,
    heartRefillPriceEur: 0.99,
    gemPack500PriceEur: 4.99,
    gemPack3000PriceEur: 24.99,
    gemPack7000PriceEur: 49.99,
    gemCostHeartRefill: 50,
    gemCostStreakFreeze: 30,
    gemCostDoubleXp: 100,
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    ...overrides,
  };
}

describe("config patch schema (strict/Zod) - Fastify flat contract", () => {
  it("accepts a valid flat partial patch", () => {
    const parsed = patchConfigSchema.parse({
      paymentsEnabled: true,
      premiumMonthlyPriceEur: 5.99,
      gemCostHeartRefill: 60,
      friendsEnabled: false,
      challengeWinGems: 20,
    });
    expect(parsed.paymentsEnabled).toBe(true);
    expect(parsed.premiumMonthlyPriceEur).toBe(5.99);
    expect(parsed.friendsEnabled).toBe(false);
  });

  it("rejects unknown keys (strict)", () => {
    expect(patchConfigSchema.safeParse({ paymentsEnabled: true, nope: true } as any).success).toBe(false);
    expect(patchConfigSchema.safeParse({ pricing: { premiumMonthlyPriceEur: 1 } } as any).success).toBe(false);
  });

  it("rejects invalid values (negative/non-int/out of bounds)", () => {
    expect(patchConfigSchema.safeParse({ premiumMonthlyPriceEur: -1 }).success).toBe(false);
    expect(patchConfigSchema.safeParse({ gemCostHeartRefill: 1.5 }).success).toBe(false);
    expect(patchConfigSchema.safeParse({ gemCostHeartRefill: 0 }).success).toBe(false);
    expect(patchConfigSchema.safeParse({ challengeWinGems: -1 }).success).toBe(false);
    expect(patchConfigSchema.safeParse({ challengeWinGems: 20000 }).success).toBe(false);
    expect(patchConfigSchema.safeParse({ messagesPerDayFree: 1001 }).success).toBe(false);
  });
});

describe("config service patch", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    invalidateFriendsConfig();
  });

  it("patchConfig updates only provided fields and returns backoffice config shape", async () => {
    const existing = makeConfig();
    const updated = makeConfig({ paymentsEnabled: true, premiumMonthlyPriceEur: 6.99, friendsEnabled: false });
    prismaMock.appConfig.findUnique
      .mockResolvedValueOnce(existing) // getOrCreateConfig
      .mockResolvedValueOnce(updated); // getBackofficeConfig
    prismaMock.appConfig.update.mockResolvedValue(updated);

    const result = await patchConfig({
      paymentsEnabled: true,
      premiumMonthlyPriceEur: 6.99,
      friendsEnabled: false,
    });

    expect(prismaMock.appConfig.update).toHaveBeenCalledTimes(1);
    const updateArg = prismaMock.appConfig.update.mock.calls[0][0];
    expect(updateArg.where).toEqual({ id: "singleton" });
    expect(updateArg.data).toEqual({
      paymentsEnabled: true,
      premiumMonthlyPriceEur: 6.99,
      friendsEnabled: false,
    });

    expect(result.paymentsEnabled).toBe(true);
    expect(result.pricing.premiumMonthlyPriceEur).toBe(6.99);
    expect(result.friends.friendsEnabled).toBe(false);
    expect(result.pricing).toHaveProperty("gemCostStreakFreeze");
    expect(result.updatedAt).toBe("2026-01-01T00:00:00.000Z");
  });

  it("getPublicConfig hides friends when user is friends-disabled", async () => {
    prismaMock.appConfig.findUnique.mockResolvedValue(makeConfig({ friendsEnabled: true }));
    prismaMock.user.findUnique.mockResolvedValue({ friendsDisabledAt: new Date() });
    const result = await getPublicConfig("u1");
    expect(result.friendsEnabled).toBe(false);
    expect(result).not.toHaveProperty("friends");
    expect(result).toHaveProperty("pricing");
  });
});
