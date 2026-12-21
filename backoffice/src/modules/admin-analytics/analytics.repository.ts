import { prisma } from "@/lib/db";

const DAY_MS = 24 * 60 * 60 * 1000;

export const adminAnalyticsRepository = {
  summary(now: Date) {
    const d1 = new Date(now.getTime() - DAY_MS);
    const d7 = new Date(now.getTime() - 7 * DAY_MS);
    const d30 = new Date(now.getTime() - 30 * DAY_MS);
    return Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: d7 } } }),
      prisma.user.count({ where: { createdAt: { gte: d30 } } }),
      prisma.activityDay.findMany({ where: { createdAt: { gte: d1 } }, select: { userId: true }, distinct: ["userId"] }),
      prisma.activityDay.findMany({ where: { createdAt: { gte: d7 } }, select: { userId: true }, distinct: ["userId"] }),
      prisma.user.aggregate({ _avg: { streak: true } }),
      prisma.user.count({ where: { createdAt: { lt: d30 } } }),
      prisma.user.count({ where: { createdAt: { lt: d30 }, activityDays: { some: { createdAt: { gte: d7 } } } } }),
    ]);
  },
  signupsSince(since: Date) {
    return prisma.$queryRaw<{ day: Date; count: bigint }[]>`
      SELECT date_trunc('day', "createdAt") AS day, COUNT(*)::bigint AS count
      FROM "User" WHERE "createdAt" >= ${since} GROUP BY day ORDER BY day ASC`;
  },
  requestsSince(since: Date) {
    return prisma.requestCount.findMany({
      where: { day: { gte: since } },
      orderBy: { day: "asc" },
      select: { day: true, count: true },
    });
  },
  requestsMonthly(since: Date) {
    return prisma.$queryRaw<{ month: Date; count: bigint }[]>`
      SELECT date_trunc('month', "day") AS month, SUM("count")::bigint AS count
      FROM "RequestCount" WHERE "day" >= ${since} GROUP BY month ORDER BY month ASC`;
  },
  topStreaks(limit: number) {
    return prisma.user.findMany({
      where: { streak: { gt: 0 } },
      orderBy: { streak: "desc" },
      take: limit,
      select: {
        id: true,
        displayName: true,
        avatarInitials: true,
        streak: true,
        leagueMemberships: {
          orderBy: { joinedAt: "desc" },
          take: 1,
          select: { leagueWeek: { select: { league: { select: { nom: true, niveau: true } } } } },
        },
      },
    });
  },
};
