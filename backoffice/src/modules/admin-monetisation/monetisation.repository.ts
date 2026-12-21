import { prisma } from "@/lib/db";

export const adminMonetisationRepository = {
  summaryCounts(now: Date, thirtyDaysAgo: Date, sevenDaysLater: Date) {
    return prisma.$transaction([
      prisma.user.count(),
      prisma.user.count({ where: { isPremium: true, OR: [{ premiumUntil: null }, { premiumUntil: { gt: now } }] } }),
      prisma.user.count({ where: { isPremium: true, personalPremiumUntil: { gt: now } } }),
      prisma.household.count({ where: { subscriptionActive: true, subscriptionUntil: { gt: now } } }),
      prisma.householdMember.count({ where: { household: { subscriptionActive: true, subscriptionUntil: { gt: now } } } }),
      prisma.user.count({ where: { isPremium: true, premiumUntil: { gt: now, lte: sevenDaysLater } } }),
      prisma.transaction.aggregate({ where: { statut: "success", createdAt: { gte: thirtyDaysAgo } }, _sum: { montant: true } }),
      prisma.transaction.count({ where: { statut: "success", createdAt: { gte: thirtyDaysAgo } } }),
      prisma.gemTransaction.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    ]);
  },
  listTransactions(where: any, page: number, pageSize: number) {
    return prisma.$transaction([
      prisma.transaction.findMany({
        where,
        select: {
          id: true, userId: true, type: true, montant: true, devise: true, statut: true, providerRef: true, createdAt: true,
          user: { select: { email: true, displayName: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.transaction.count({ where }),
    ]);
  },
};
