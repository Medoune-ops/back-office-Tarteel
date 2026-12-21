import { prisma } from "@/lib/db";

export const adminSupportRepository = {
  groupThreads() {
    return prisma.supportMessage.groupBy({
      by: ["userId"],
      _max: { createdAt: true },
      _count: { _all: true },
    });
  },
  unreadCounts() {
    return prisma.supportMessage.groupBy({
      by: ["userId"],
      where: { fromAdmin: false, read: false },
      _count: { _all: true },
    });
  },
  usersByIds(ids: string[], q?: string) {
    return prisma.user.findMany({
      where: {
        id: { in: ids },
        ...(q
          ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { displayName: { contains: q, mode: "insensitive" } }] }
          : {}),
      },
      select: { id: true, email: true, displayName: true, avatarInitials: true },
    });
  },
  lastMessages(userIds: string[]) {
    return prisma.supportMessage.findMany({
      where: { userId: { in: userIds } },
      orderBy: { createdAt: "desc" },
      select: { userId: true, message: true, fromAdmin: true },
    });
  },
  summaryCounts(since: Date) {
    return prisma.$transaction([
      prisma.supportMessage.count({ where: { fromAdmin: false, read: false } }),
      prisma.supportMessage.groupBy({ by: ["userId"], orderBy: { userId: "asc" } }),
      prisma.supportMessage.count({ where: { fromAdmin: false, createdAt: { gte: since } } }),
    ]);
  },
  findUser(id: string) {
    return prisma.user.findUnique({ where: { id }, select: { id: true } });
  },
  getThreadMessages(userId: string) {
    return prisma.$transaction(async (tx) => {
      const rows = await tx.supportMessage.findMany({ where: { userId }, orderBy: { createdAt: "asc" } });
      if (!rows.length) return rows;
      if (rows.some((m) => !m.fromAdmin && !m.read)) {
        await tx.supportMessage.updateMany({
          where: { userId, fromAdmin: false, read: false },
          data: { read: true, readAt: new Date() },
        });
      }
      return rows;
    });
  },
  createReply(userId: string, message: string) {
    return prisma.supportMessage.create({
      data: { userId, message, fromAdmin: true },
      select: { id: true, createdAt: true },
    });
  },
};
