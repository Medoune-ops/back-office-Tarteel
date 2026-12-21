import type { AppConfig, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export const adminConfigRepository = {
  findSingleton() {
    return prisma.appConfig.findUnique({ where: { id: "singleton" } });
  },
  upsertSingleton(create: Prisma.AppConfigUncheckedCreateInput) {
    return prisma.appConfig.upsert({ where: { id: "singleton" }, create, update: {} });
  },
  updateSingleton(data: Prisma.AppConfigUpdateInput) {
    return prisma.appConfig.update({ where: { id: "singleton" }, data });
  },
  findUserFriendsDisabledAt(userId: string) {
    return prisma.user.findUnique({ where: { id: userId }, select: { friendsDisabledAt: true } });
  },
};
