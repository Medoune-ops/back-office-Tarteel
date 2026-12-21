import type { Prisma } from "@prisma/client";
import { err } from "@/lib/errors";
import { env } from "@/lib/env";
import { computePremiumUntil, isPremiumActive } from "@/lib/premium";
import { computeHeartsSnapshot } from "@/lib/hearts";
import { grantBody, sendToUser } from "@/lib/push";
import type { BanInput, GrantGemsInput, GrantHeartsInput, GrantPremiumInput, ListUsersInput, BulkGrantInput } from "./users.schemas";
import { adminUsersRepository } from "./users.repository";

type LeagueBrief = { name: string; tier: number } | null;

export function serializeUser(u: any): Record<string, unknown> {
  const now = new Date();
  const premium = isPremiumActive(u, now);
  const hearts = computeHeartsSnapshot(
    { hearts: u.hearts ?? 0, lastHeartLossAt: u.lastHeartLossAt ?? null },
    premium,
    now,
  );
  const membership = u.leagueMemberships?.[0]?.leagueWeek?.league;
  const league: LeagueBrief = membership ? { name: membership.nom, tier: membership.niveau } : null;
  return {
    id: u.id,
    email: u.email,
    displayName: u.displayName,
    avatarInitials: u.avatarInitials ?? null,
    xp: u.weeklyXp ?? 0,
    streak: u.streak,
    hearts: hearts.hearts,
    gems: u.gems,
    isPremium: premium,
    premiumUntil: u.premiumUntil ? new Date(u.premiumUntil).toISOString() : null,
    league,
    isBanned: u.bannedAt != null,
    bannedAt: u.bannedAt ? new Date(u.bannedAt).toISOString() : null,
    bannedReason: u.bannedReason ?? null,
    createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : new Date().toISOString(),
  };
}

export async function listUsers(query: ListUsersInput) {
  const where: Prisma.UserWhereInput = {};
  if (query.q) {
    where.OR = [
      { email: { contains: query.q, mode: "insensitive" } },
      { displayName: { contains: query.q, mode: "insensitive" } },
    ];
  }
  if (query.status === "premium") where.isPremium = true;
  else if (query.status === "free") where.isPremium = false;
  else if (query.status === "banned") where.bannedAt = { not: null };

  const [users, total] = await adminUsersRepository.list(where, query.page, query.pageSize);
  return {
    users: users.map((u) => serializeUser(u as any)),
    pagination: { page: query.page, pageSize: query.pageSize, total, totalPages: Math.ceil(total / query.pageSize) },
  };
}

async function getUserOr404(id: string) {
  const u = await adminUsersRepository.findById(id);
  if (!u) throw err(404, "NOT_FOUND", "User not found");
  return u;
}

async function notify(userId: string, kind: "hearts" | "gems" | "premium", amount: number, lang: string, indefinite = false) {
  await sendToUser(userId, {
    title: "Tarteel",
    body: grantBody(kind, amount, lang, indefinite),
    data: { type: "admin_grant", kind, amount },
  });
}

async function createPendingGift(userId: string, kind: "hearts" | "gems" | "premium", amount: number) {
  try {
    await adminUsersRepository.createPendingGift(userId, kind, amount);
  } catch {
    // best effort
  }
}

export async function banUser(id: string, input: BanInput | string | undefined) {
  const reason = typeof input === "string" ? input : input?.reason;
  await getUserOr404(id);
  const now = new Date();
  const [updated] = await adminUsersRepository.ban(id, reason, now);
  return serializeUser({ ...updated, leagueMemberships: [] });
}

export async function unbanUser(id: string) {
  await getUserOr404(id);
  const updated = await adminUsersRepository.unban(id);
  return serializeUser({ ...updated, leagueMemberships: [] });
}

export async function grantHearts(id: string, input: GrantHeartsInput | number) {
  const amount = typeof input === "number" ? input : input.amount;
  const user = await getUserOr404(id);
  const now = new Date();
  const max = env().MAX_HEARTS;
  const current = computeHeartsSnapshot(
    { hearts: user.hearts, lastHeartLossAt: user.lastHeartLossAt },
    isPremiumActive(user, now),
    now,
  );
  const newHearts = Math.min(max, current.hearts + amount);
  const updated = await adminUsersRepository.grantHearts(id, newHearts, newHearts >= max ? null : current.lastHeartLossAt);
  await createPendingGift(id, "hearts", amount);
  await notify(id, "hearts", amount, user.language).catch(() => undefined);
  return serializeUser({ ...updated, leagueMemberships: [] });
}

export async function grantGems(id: string, input: GrantGemsInput | number) {
  const amount = typeof input === "number" ? input : input.amount;
  const user = await getUserOr404(id);
  const updated = await adminUsersRepository.grantGems(id, amount);
  await createPendingGift(id, "gems", amount);
  await notify(id, "gems", amount, user.language).catch(() => undefined);
  return serializeUser({ ...updated, leagueMemberships: [] });
}

export async function grantPremium(id: string, input: GrantPremiumInput | number | "lifetime") {
  const durationDays = typeof input === "object" && input !== null ? input.durationDays : input;
  const user = await getUserOr404(id);
  const until = computePremiumUntil(durationDays);
  const updated = await adminUsersRepository.grantPremium(id, until);
  const amount = durationDays === "lifetime" ? 0 : (durationDays as number);
  await createPendingGift(id, "premium", amount);
  await notify(id, "premium", amount, user.language, durationDays === "lifetime").catch(() => undefined);
  return serializeUser({ ...updated, leagueMemberships: [] });
}

export async function revokeGrantedPremium(id: string) {
  const user = await getUserOr404(id);
  if (!user.isPremium) return serializeUser({ ...user, leagueMemberships: [] });
  const paid = await adminUsersRepository.hasPaidPremium(id);
  if (paid) return serializeUser({ ...user, leagueMemberships: [] });
  const updated = await adminUsersRepository.revokePremium(id);
  return serializeUser({ ...updated, leagueMemberships: [] });
}

export function mapSegmentToWhere(segment: string): Prisma.UserWhereInput {
  if (segment === "premium") return { isPremium: true };
  if (segment === "free") return { isPremium: false };
  if (segment === "banned") return { bannedAt: { not: null } };
  return {};
}

export async function bulkGrant(input: BulkGrantInput) {
  let userIds: string[] = [];
  if ("segment" in input.target) {
    const users = await adminUsersRepository.listIdsByWhere(mapSegmentToWhere(input.target.segment));
    userIds = users.map((u) => u.id);
  } else {
    const existing = await adminUsersRepository.findExistingIds(input.target.userIds);
    userIds = existing.map((u) => u.id);
  }

  let succeeded = 0;
  let failed = 0;
  for (let i = 0; i < userIds.length; i += 10) {
    const batch = userIds.slice(i, i + 10);
    await Promise.all(
      batch.map(async (userId) => {
        try {
          if (input.gift.kind === "hearts") await grantHearts(userId, { amount: input.gift.amount });
          else if (input.gift.kind === "gems") await grantGems(userId, { amount: input.gift.amount });
          else await grantPremium(userId, { durationDays: input.gift.durationDays });
          succeeded++;
        } catch {
          failed++;
        }
      }),
    );
  }
  return { targeted: userIds.length, succeeded, failed };
}
