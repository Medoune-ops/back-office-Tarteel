import type { Report, ReportStatus } from "@prisma/client";
import { err } from "@/lib/errors";
import { banUser } from "@/modules/admin-users/users.service";
import { adminModerationRepository } from "./moderation.repository";

export async function listReports(query: { status?: string; targetUserId?: string; cursor?: string; limit: number }) {
  const where: any = {};
  if (query.status && query.status !== "all") where.status = query.status as ReportStatus;
  if (query.targetUserId) where.targetUserId = query.targetUserId;

  const order = query.status === "open" ? "asc" : "desc";
  const reports = await adminModerationRepository.listReports(where, order as "asc" | "desc", query.limit, query.cursor);

  const hasMore = reports.length > query.limit;
  const page = reports.slice(0, query.limit);

  const targetIds = [...new Set(page.map((r) => r.targetUserId))];
  const [counts, messages, achievements] = await Promise.all([
    adminModerationRepository.groupCounts(targetIds),
    adminModerationRepository.messagesByIds(page.filter((r) => r.targetKind === "message").map((r) => r.targetRef)),
    adminModerationRepository.achievementsByIds(page.filter((r) => r.targetKind === "achievement").map((r) => r.targetRef)),
  ]);
  const countMap = new Map(counts.map((c) => [c.targetUserId, typeof c._count === "object" ? (c._count as any)._all ?? 0 : Number(c._count ?? 0)]));
  const msgMap = new Map(messages.map((m) => [m.id, m]));
  const achMap = new Map(achievements.map((a) => [a.id, a]));

  const brief = (u: any) => ({
    id: u.id,
    email: u.email,
    displayName: u.displayName ?? null,
    username: (u as any).username ?? null,
    bannedAt: u.bannedAt ? u.bannedAt.toISOString() : null,
    friendsDisabledAt: u.friendsDisabledAt ? u.friendsDisabledAt.toISOString() : null,
  });

  const items = page.map((r) => {
    let target: unknown = null;
    if (r.targetKind === "message") {
      const m = msgMap.get(r.targetRef);
      if (m) target = { id: m.id, kind: m.kind, payload: m.payload, note: m.note, createdAt: m.createdAt.toISOString(), senderId: m.senderId };
    } else if (r.targetKind === "achievement") {
      const a = achMap.get(r.targetRef);
      if (a) target = { id: a.id, type: a.type, payload: a.payload, createdAt: a.createdAt.toISOString() };
    }
    return {
      id: r.id,
      status: r.status,
      reason: r.reason,
      details: r.details,
      targetKind: r.targetKind,
      targetRef: r.targetRef,
      createdAt: r.createdAt.toISOString(),
      reporter: brief((r as any).reporter),
      targetUser: brief((r as any).targetUser),
      reportsAgainstTarget: countMap.get(r.targetUserId) ?? 0,
      target,
    };
  });

  return { items, nextCursor: hasMore ? page[page.length - 1].id : null };
}

export async function moderationSummary() {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [open, last24h] = await adminModerationRepository.summary(since);
  return { open, last24h };
}

async function logAction(adminUserId: string, action: string, metadata: Record<string, unknown>, ipAddress?: string | null) {
  await adminModerationRepository.log(adminUserId, action, metadata, ipAddress);
}

export async function resolveReport(
  id: string,
  action: "dismiss" | "disable_friends" | "ban",
  note: string | undefined,
  adminUserId: string,
  ipAddress?: string | null,
) {
  const report = await adminModerationRepository.findReport(id);
  if (!report) throw err(404, "NOT_FOUND", "Report not found");

  if (action === "dismiss") {
    const updated = await adminModerationRepository.updateReportStatus(id, "reviewed");
    await logAction(adminUserId, "moderation.dismiss", { reportId: id, targetUserId: report.targetUserId, note: note ?? null }, ipAddress);
    return updated;
  }

  if (action === "disable_friends") {
    await adminModerationRepository.transaction(async (tx) => {
      await tx.user.update({ where: { id: report.targetUserId }, data: { friendsDisabledAt: new Date() } });
      await tx.report.updateMany({ where: { targetUserId: report.targetUserId, status: "open" }, data: { status: "actioned" } });
      await tx.adminActivityLog.create({
        data: { adminUserId, action: "moderation.disable_friends", ipAddress: ipAddress ?? null, metadata: { reportId: id, targetUserId: report.targetUserId, note: note ?? null } as any },
      });
    });
    return adminModerationRepository.findReport(id);
  }

  await banUser(report.targetUserId, { reason: note ?? `report:${id}` });
  await adminModerationRepository.transaction(async (tx) => {
    await tx.report.updateMany({ where: { targetUserId: report.targetUserId, status: "open" }, data: { status: "actioned" } });
    await tx.adminActivityLog.create({
      data: { adminUserId, action: "moderation.ban", ipAddress: ipAddress ?? null, metadata: { reportId: id, targetUserId: report.targetUserId, note: note ?? null } as any },
    });
  });
  return adminModerationRepository.findReport(id);
}

export async function setFriendsDisabled(
  userId: string,
  disabled: boolean,
  adminUserId: string,
  ipAddress?: string | null,
) {
  const user = await adminModerationRepository.findUserBrief(userId);
  if (!user) throw err(404, "NOT_FOUND", "User not found");
  const updated = await adminModerationRepository.transaction(async (tx) => {
    const u = await tx.user.update({ where: { id: userId }, data: { friendsDisabledAt: disabled ? new Date() : null } });
    await tx.adminActivityLog.create({
      data: {
        adminUserId,
        action: disabled ? "moderation.disable_friends" : "moderation.enable_friends",
        ipAddress: ipAddress ?? null,
        metadata: { targetUserId: userId } as any,
      },
    });
    return u;
  });
  return {
    id: updated.id,
    email: updated.email,
    displayName: updated.displayName,
    username: (updated as any).username ?? null,
    bannedAt: updated.bannedAt ? updated.bannedAt.toISOString() : null,
    friendsDisabledAt: updated.friendsDisabledAt ? updated.friendsDisabledAt.toISOString() : null,
  };
}
