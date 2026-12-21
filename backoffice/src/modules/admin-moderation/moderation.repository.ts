import type { Prisma, ReportStatus } from "@prisma/client";
import { prisma } from "@/lib/db";

export const adminModerationRepository = {
  listReports(where: Prisma.ReportWhereInput, order: "asc" | "desc", limit: number, cursor?: string) {
    return prisma.report.findMany({
      where,
      include: { reporter: true, targetUser: true },
      orderBy: { createdAt: order },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
  },
  groupCounts(targetIds: string[]) {
    return prisma.report.groupBy({
      by: ["targetUserId"],
      where: { targetUserId: { in: targetIds } },
      orderBy: { targetUserId: "asc" },
      _count: { _all: true },
    });
  },
  messagesByIds(ids: string[]) {
    return prisma.friendMessage.findMany({ where: { id: { in: ids } } });
  },
  achievementsByIds(ids: string[]) {
    return prisma.achievement.findMany({ where: { id: { in: ids } } });
  },
  summary(since: Date) {
    return prisma.$transaction([
      prisma.report.count({ where: { status: "open" } }),
      prisma.report.count({ where: { createdAt: { gte: since } } }),
    ]);
  },
  findReport(id: string) {
    return prisma.report.findUnique({ where: { id } });
  },
  updateReportStatus(id: string, status: ReportStatus) {
    return prisma.report.update({ where: { id }, data: { status } });
  },
  updateManyReports(where: Prisma.ReportWhereInput, status: ReportStatus) {
    return prisma.report.updateMany({ where, data: { status } });
  },
  setUserFriendsDisabled(userId: string, disabledAt: Date | null) {
    return prisma.user.update({ where: { id: userId }, data: { friendsDisabledAt: disabledAt } });
  },
  findUserBrief(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, displayName: true, username: true, bannedAt: true, friendsDisabledAt: true },
    });
  },
  log(adminUserId: string, action: string, metadata: unknown, ipAddress?: string | null) {
    return prisma.adminActivityLog.create({
      data: { adminUserId, action, ipAddress: ipAddress ?? null, metadata: metadata as any },
    });
  },
  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return prisma.$transaction(fn);
  },
};
