import { z } from "zod";

/** Flat strict partial, matching Fastify adminConfig.schemas.ts. */
export const patchConfigSchema = z
  .object({
    paymentsEnabled: z.boolean().optional(),
    globalPremiumPromoActive: z.boolean().optional(),
    emailVerificationEnabled: z.boolean().optional(),
    friendsEnabled: z.boolean().optional(),
    friendsBetaUserIds: z.array(z.string().min(1)).max(1000).optional(),
    challengeRewardsEnabled: z.boolean().optional(),
    challengeWinGems: z.number().int().min(0).max(10000).optional(),
    challengeCompleteGems: z.number().int().min(0).max(10000).optional(),
    challengeRewardedPerWeek: z.number().int().min(0).max(100).optional(),
    messagesPerDayFree: z.number().int().min(0).max(1000).optional(),
    messagesPerDayPremium: z.number().int().min(0).max(1000).optional(),
    premiumMonthlyPriceEur: z.number().positive().optional(),
    premiumYearlyPriceEur: z.number().positive().optional(),
    premiumFamilyMonthlyPriceEur: z.number().positive().optional(),
    premiumFamilyYearlyPriceEur: z.number().positive().optional(),
    streakRepairPriceEur: z.number().positive().optional(),
    heartRefillPriceEur: z.number().positive().optional(),
    gemPack500PriceEur: z.number().positive().optional(),
    gemPack3000PriceEur: z.number().positive().optional(),
    gemPack7000PriceEur: z.number().positive().optional(),
    gemCostHeartRefill: z.number().int().positive().optional(),
    gemCostStreakFreeze: z.number().int().positive().optional(),
    gemCostDoubleXp: z.number().int().positive().optional(),
  })
  .strict();

export type PatchConfigInput = z.infer<typeof patchConfigSchema>;
