import { env } from "./env";

/** Exact port of Fastify core/hearts.ts. */
export interface HeartState {
  hearts: number;
  lastHeartLossAt: Date | null;
}

export interface HeartSnapshot extends HeartState {
  msUntilNextHeart: number;
  outOfHearts: boolean;
  unlimited: boolean;
}

export function maxHearts(): number {
  return env().MAX_HEARTS;
}

export function heartRegenMs(): number {
  return env().HEART_REGEN_MS ?? env().HEART_REGEN_MINUTES * 60 * 1000;
}

export function computeHearts(state: HeartState, isPremium: boolean, now: Date = new Date()): HeartState {
  const MAX = maxHearts();
  const REGEN = heartRegenMs();
  if (isPremium) return { hearts: MAX, lastHeartLossAt: null };

  const { hearts, lastHeartLossAt } = state;
  if (hearts >= MAX || lastHeartLossAt == null) {
    return {
      hearts: Math.min(hearts, MAX),
      lastHeartLossAt: hearts >= MAX ? null : lastHeartLossAt,
    };
  }

  const elapsed = now.getTime() - lastHeartLossAt.getTime();
  const regened = Math.floor(elapsed / REGEN);
  if (regened <= 0) return { hearts, lastHeartLossAt };

  const newHearts = Math.min(MAX, hearts + regened);
  if (newHearts >= MAX) return { hearts: MAX, lastHeartLossAt: null };
  return {
    hearts: newHearts,
    lastHeartLossAt: new Date(lastHeartLossAt.getTime() + regened * REGEN),
  };
}

export function msUntilNextHeart(state: HeartState, isPremium: boolean, now: Date = new Date()): number {
  const REGEN = heartRegenMs();
  if (isPremium || state.hearts >= maxHearts() || state.lastHeartLossAt == null) return 0;
  const elapsed = (now.getTime() - state.lastHeartLossAt.getTime()) % REGEN;
  return REGEN - elapsed;
}

export function snapshot(state: HeartState, isPremium: boolean, now: Date = new Date()): HeartSnapshot {
  const synced = computeHearts(state, isPremium, now);
  return {
    ...synced,
    msUntilNextHeart: msUntilNextHeart(synced, isPremium, now),
    outOfHearts: !isPremium && synced.hearts <= 0,
    unlimited: isPremium,
    hearts: isPremium ? maxHearts() : synced.hearts,
  };
}

/** Backwards-compatible helper used by the users service. */
export function computeHeartsSnapshot(state: HeartState, isPremium = false, now: Date = new Date()): HeartSnapshot {
  return snapshot(state, isPremium, now);
}
