/** Exact port of Fastify core/premium.ts. */
export const INDEFINITE_PREMIUM_UNTIL = new Date("2999-01-01T00:00:00.000Z");

export function isPremiumActive(
  user: { isPremium: boolean; premiumUntil: Date | null },
  now: Date = new Date(),
): boolean {
  if (!user.isPremium) return false;
  // premiumUntil: null is treated as "no premium" — use the sentinel above.
  if (user.premiumUntil == null) return false;
  return user.premiumUntil.getTime() > now.getTime();
}

export function computePremiumUntil(durationDays: number | "lifetime", now: Date = new Date()): Date {
  if (durationDays === "lifetime") return new Date(INDEFINITE_PREMIUM_UNTIL);
  return new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);
}
