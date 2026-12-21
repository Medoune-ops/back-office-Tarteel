import type { Prisma, User } from "@prisma/client";
import { prisma } from "@/lib/db";

const leagueSelect = {
  leagueMemberships: {
    orderBy: { joinedAt: "desc" as const },
    take: 1,
    select: { leagueWeek: { select: { league: { select: { nom: true, niveau: true } } } } },
  },
};

export type UserWithLeague = Prisma.UserGetPayload<{ include: typeof leagueSelect }>;

export const adminUsersRepository = {
  list(where: Prisma.UserWhereInput, page: number, pageSize: number) {
    return Promise.all([
      prisma.user.findMany({
        where,
        include: leagueSelect,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.user.count({ where }),
    ]);
  },
  findById(id: string) {
    return prisma.user.findUnique({ where: { id } });
  },
  findByIdWithLeague(id: string) {
    return prisma.user.findUnique({ where: { id }, include: leagueSelect });
  },
  ban(id: string, reason: string | undefined, when: Date) {
    return prisma.$transaction([
      prisma.user.update({ where: { id }, data: { bannedAt: when, bannedReason: reason ?? null } }),
      prisma.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: when } }),
    ]);
  },
  unban(id: string) {
    return prisma.user.update({ where: { id }, data: { bannedAt: null, bannedReason: null } });
  },
  grantHearts(id: string, hearts: number, lastHeartLossAt: Date | null) {
    return prisma.user.update({ where: { id }, data: { hearts, lastHeartLossAt } });
  },
  grantGems(id: string, amount: number) {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.update({ where: { id }, data: { gems: { increment: amount } } });
      await tx.gemTransaction.create({ data: { userId: id, amount, reason: "admin_grant", ref: null } });
      return user;
    });
  },
  grantPremium(id: string, premiumUntil: Date) {
    return prisma.user.update({
      where: { id },
      data: { isPremium: true, premiumUntil, personalPremiumUntil: premiumUntil },
    });
  },
  hasPaidPremium(id: string) {
    return prisma.transaction.findFirst({
      where: { userId: id, type: "premium_subscription", statut: "success" },
      select: { id: true },
    });
  },
  revokePremium(id: string) {
    return prisma.user.update({
      where: { id },
      data: { isPremium: false, premiumUntil: null, personalPremiumUntil: null },
    });
  },
  createPendingGift(userId: string, kind: "hearts" | "gems" | "premium", amount: number) {
    return prisma.pendingGift.create({ data: { userId, kind, amount } });
  },
  listIdsByWhere(where: Prisma.UserWhereInput) {
    return prisma.user.findMany({ where, select: { id: true }, orderBy: { createdAt: "asc" } });
  },
  findExistingIds(ids: string[]) {
    return prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true } });
  },
};
