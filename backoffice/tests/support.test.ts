import { describe, it, expect, vi, beforeEach } from "vitest";

const prismaMock = vi.hoisted(() => ({
  user: { findUnique: vi.fn() },
  supportMessage: { findMany: vi.fn(), updateMany: vi.fn(), create: vi.fn() },
  $transaction: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

const pushMock = vi.hoisted(() => ({
  sendToUser: vi.fn(async () => ({ sent: 1, disabled: [], errors: [] })),
  sendPushToTokens: vi.fn(async () => ({ sent: 1, disabled: [], errors: [] })),
}));
vi.mock("@/lib/push", () => pushMock);

import { getThread, reply } from "@/modules/admin-support/support.service";

describe("support thread + reply", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.$transaction.mockImplementation(async (fn: any) => fn(prismaMock));
  });

  it("getThread returns messages and marks unread user messages as read", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: "u1" });
    prismaMock.supportMessage.findMany.mockResolvedValue([
      { id: "m1", userId: "u1", message: "Hello", fromAdmin: false, read: false, readAt: null, createdAt: new Date("2026-01-01T00:00:00Z") },
      { id: "m2", userId: "u1", message: "Hi", fromAdmin: true, read: true, readAt: null, createdAt: new Date("2026-01-01T00:01:00Z") },
    ]);
    prismaMock.supportMessage.updateMany.mockResolvedValue({ count: 1 });

    const result = await getThread("u1");

    expect(prismaMock.user.findUnique).toHaveBeenCalledWith({ where: { id: "u1" }, select: { id: true } });
    expect(prismaMock.supportMessage.updateMany).toHaveBeenCalledTimes(1);
    const upd = prismaMock.supportMessage.updateMany.mock.calls[0][0];
    expect(upd.where).toEqual({ userId: "u1", fromAdmin: false, read: false });
    expect(upd.data.read).toBe(true);
    expect(upd.data.readAt).toBeInstanceOf(Date);
    expect(result.messages[0].createdAt).toBe("2026-01-01T00:00:00.000Z");
  });

  it("getThread 404s when user missing or no messages", async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce(null);
    await expect(getThread("missing")).rejects.toMatchObject({ status: 404, code: "NOT_FOUND" });

    prismaMock.user.findUnique.mockResolvedValueOnce({ id: "u1" });
    prismaMock.supportMessage.findMany.mockResolvedValueOnce([]);
    await expect(getThread("u1")).rejects.toMatchObject({ status: 404, code: "NOT_FOUND" });
  });

  it("reply creates an admin message and sends push (best-effort)", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: "u1" });
    prismaMock.supportMessage.create.mockResolvedValue({ id: "m3", createdAt: new Date("2026-01-02T00:00:00Z") });

    const result = await reply("u1", "We fixed it");

    expect(prismaMock.supportMessage.create).toHaveBeenCalledWith({
      data: { userId: "u1", message: "We fixed it", fromAdmin: true },
      select: { id: true, createdAt: true },
    });
    expect(pushMock.sendToUser).toHaveBeenCalledWith("u1", {
      title: "Réponse du support Tarteel",
      body: "We fixed it",
      data: { kind: "support_reply" },
    });
    expect(result).toEqual({ id: "m3", createdAt: "2026-01-02T00:00:00.000Z" });
  });

  it("reply still succeeds when push fails (best-effort)", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: "u1" });
    prismaMock.supportMessage.create.mockResolvedValue({ id: "m4", createdAt: new Date("2026-01-02T00:00:00Z") });
    pushMock.sendToUser.mockRejectedValueOnce(new Error("push down"));

    const result = await reply("u1", "Hello");
    expect(result.id).toBe("m4");
  });
});
