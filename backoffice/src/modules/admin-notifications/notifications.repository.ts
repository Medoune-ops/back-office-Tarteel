import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export const adminNotificationsRepository = {
  activeTokensForAudience(audience: "all" | "premium" | "free") {
    const where: Prisma.DeviceTokenWhereInput = {
      disabledAt: null,
      user: {
        ...(audience === "premium" ? { isPremium: true } : audience === "free" ? { isPremium: false } : {}),
      },
    };
    return prisma.deviceToken.findMany({ where, select: { token: true } });
  },
  logBroadcast(adminUserId: string, metadata: unknown) {
    return prisma.adminActivityLog.create({
      data: { adminUserId, action: "notification.broadcast", metadata: metadata as any },
    });
  },
  listBroadcasts(limit: number) {
    return prisma.adminActivityLog.findMany({
      where: { action: "notification.broadcast" },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: { adminUser: { select: { displayName: true } } },
    });
  },
};
