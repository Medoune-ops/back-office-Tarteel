import { describe, it, expect, vi, beforeEach } from "vitest";

const prismaMock = vi.hoisted(() => ({
  report: {
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  adminActivityLog: {
    create: vi.fn(),
  },
  user: {
    update: vi.fn(),
    findUnique: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

const banMock = vi.hoisted(() => ({
  banUser: vi.fn(async () => ({ id: "u-target", isBanned: true })),
}));
vi.mock("@/modules/admin-users/users.service", () => banMock);

import { resolveReport } from "@/modules/admin-moderation/moderation.service";

function makeReport(overrides: Record<string, unknown> = {}) {
  return {
    id: "r1",
    status: "open",
    reason: "spam",
    details: null,
    targetKind: "message",
    targetRef: "msg1",
    reporterId: "u-reporter",
    targetUserId: "u-target",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    ...overrides,
  };
}

describe("moderation resolve actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.$transaction.mockImplementation(async (fn: any) => fn(prismaMock));
  });

  it("dismiss marks report reviewed and logs action", async () => {
    const report = makeReport();
    prismaMock.report.findUnique.mockResolvedValue(report);
    prismaMock.report.update.mockResolvedValue({ ...report, status: "reviewed" });
    prismaMock.adminActivityLog.create.mockResolvedValue({});

    const result = await resolveReport("r1", "dismiss", "looks fine", "admin1");

    expect(prismaMock.report.update).toHaveBeenCalledWith({ where: { id: "r1" }, data: { status: "reviewed" } });
    expect(prismaMock.adminActivityLog.create).toHaveBeenCalledWith({
      data: {
        adminUserId: "admin1",
        action: "moderation.dismiss",
        ipAddress: null,
        metadata: { reportId: "r1", targetUserId: "u-target", note: "looks fine" },
      },
    });
    expect(banMock.banUser).not.toHaveBeenCalled();
    expect(result.status).toBe("reviewed");
  });

  it("disable_friends disables target's friends, actiones open reports, logs action", async () => {
    const report = makeReport();
    prismaMock.report.findUnique.mockResolvedValueOnce(report); // initial fetch
    prismaMock.report.findUnique.mockResolvedValueOnce({ ...report, status: "actioned" }); // return
    prismaMock.user.update.mockResolvedValue({});
    prismaMock.report.updateMany.mockResolvedValue({ count: 2 });
    prismaMock.adminActivityLog.create.mockResolvedValue({});

    const result = await resolveReport("r1", "disable_friends", "abuse", "admin1");

    expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: "u-target" },
      data: { friendsDisabledAt: expect.any(Date) },
    });
    expect(prismaMock.report.updateMany).toHaveBeenCalledWith({
      where: { targetUserId: "u-target", status: "open" },
      data: { status: "actioned" },
    });
    expect(prismaMock.adminActivityLog.create).toHaveBeenCalledWith({
      data: {
        adminUserId: "admin1",
        action: "moderation.disable_friends",
        ipAddress: null,
        metadata: { reportId: "r1", targetUserId: "u-target", note: "abuse" },
      },
    });
    expect(banMock.banUser).not.toHaveBeenCalled();
    expect(result.status).toBe("actioned");
  });

  it("ban bans target, actiones open reports, logs action", async () => {
    const report = makeReport();
    prismaMock.report.findUnique.mockResolvedValueOnce(report);
    prismaMock.report.findUnique.mockResolvedValue({ ...report, status: "actioned" });
    prismaMock.report.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.adminActivityLog.create.mockResolvedValue({});

    const result = await resolveReport("r1", "ban", "severe", "admin1");

    expect(banMock.banUser).toHaveBeenCalledWith("u-target", { reason: "severe" });
    expect(prismaMock.report.updateMany).toHaveBeenCalledWith({
      where: { targetUserId: "u-target", status: "open" },
      data: { status: "actioned" },
    });
    expect(prismaMock.adminActivityLog.create).toHaveBeenCalledWith({
      data: {
        adminUserId: "admin1",
        action: "moderation.ban",
        ipAddress: null,
        metadata: { reportId: "r1", targetUserId: "u-target", note: "severe" },
      },
    });
    // ban uses default reason when note missing
    await resolveReport("r1", "ban", undefined, "admin1");
    expect(banMock.banUser).toHaveBeenLastCalledWith("u-target", { reason: "report:r1" });

    expect(result.status).toBe("actioned");
  });

  it("returns 404 for unknown report", async () => {
    prismaMock.report.findUnique.mockResolvedValue(null);
    await expect(resolveReport("missing", "dismiss", undefined, "admin1")).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
    });
  });
});
