import type { AdminModule, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export const adminAuthRepository = {
  findByEmail(email: string) {
    return prisma.adminUser.findUnique({ where: { email } });
  },
  findById(id: string) {
    return prisma.adminUser.findUnique({ where: { id } });
  },
  findByIdWithPermissions(id: string) {
    return prisma.adminUser.findUnique({ where: { id }, include: { permissions: true } });
  },
  listActiveMembers() {
    return prisma.adminUser.findMany({
      where: { disabledAt: null },
      include: { permissions: true },
      orderBy: { createdAt: "asc" },
    });
  },
  createAdmin(data: Prisma.AdminUserUncheckedCreateInput) {
    return prisma.adminUser.create({ data });
  },
  updatePassword(adminUserId: string, passwordHash: string) {
    return prisma.adminUser.update({ where: { id: adminUserId }, data: { passwordHash } });
  },
  createRefreshToken(data: { adminUserId: string; tokenHash: string; deviceId: string; expiresAt: Date }) {
    return prisma.adminRefreshToken.create({ data });
  },
  findRefreshByHash(tokenHash: string) {
    return prisma.adminRefreshToken.findUnique({ where: { tokenHash } });
  },
  revokeRefreshToken(id: string, when: Date) {
    return prisma.adminRefreshToken.update({ where: { id }, data: { revokedAt: when } });
  },
  revokeAll(adminUserId: string, when: Date) {
    return prisma.adminRefreshToken.updateMany({ where: { adminUserId, revokedAt: null }, data: { revokedAt: when } });
  },
  revokeByDevice(adminUserId: string, deviceId: string, when: Date) {
    return prisma.adminRefreshToken.updateMany({
      where: { adminUserId, deviceId, revokedAt: null },
      data: { revokedAt: when },
    });
  },
  replacePermissions(
    adminUserId: string,
    permissions: { module: AdminModule; canView: boolean; canEdit: boolean }[],
  ) {
    return prisma.$transaction([
      prisma.adminPermission.deleteMany({ where: { adminUserId } }),
      ...(permissions.length
        ? [prisma.adminPermission.createMany({ data: permissions.map((p) => ({ adminUserId, ...p })) })]
        : []),
    ]);
  },
  logActivity(data: { adminUserId: string; action: string; metadata?: unknown; ipAddress?: string | null }) {
    return prisma.adminActivityLog.create({
      data: {
        adminUserId: data.adminUserId,
        action: data.action,
        metadata: (data.metadata as any) ?? undefined,
        ipAddress: data.ipAddress ?? null,
      },
    });
  },
  listActivity(memberId?: string) {
    return prisma.adminActivityLog.findMany({
      where: memberId ? { adminUserId: memberId } : {},
      include: { adminUser: { select: { displayName: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  },
};
