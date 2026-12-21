import { describe, it, expect, vi, beforeEach } from "vitest";

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    update: vi.fn(),
    findMany: vi.fn(),
  },
  gemTransaction: {
    create: vi.fn(),
  },
  pendingGift: {
    create: vi.fn(),
  },
  transaction: {
    findFirst: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

const pushMock = vi.hoisted(() => ({
  sendPushToTokens: vi.fn(async () => ({ targeted: 0, sent: 0, disabled: 0 })),
  localizedGrantText: vi.fn(() => ({ title: "Tarteel", body: "ok" })),
}));

vi.mock("@/lib/push", () => pushMock);

import { grantHearts, grantGems, grantPremium, revokeGrantedPremium } from "@/modules/admin-users/users.service";

function makeUser(overrides: Record<string, unknown> = {}) {
  return {
    id: "u1",
    email: "u1@example.com",
    displayName: "User 1",
    avatarInitials: "U1",
    xp: 0,
    weeklyXp: 10,
    streak: 2,
    hearts: 4,
    lastHeartLossAt: new Date("2026-01-01T00:00:00.000Z"),
    gems: 100,
    isPremium: false,
    premiumUntil: null,
    personalPremiumUntil: null,
    bannedAt: null,
    bannedReason: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    ...overrides,
  };
}

describe("admin grants", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.$transaction.mockImplementation(async (arg: any) => {
      if (typeof arg === "function") return arg(prismaMock);
      if (Array.isArray(arg)) return Promise.all(arg);
      return arg;
    });
    // default: no device tokens / no push target
    prismaMock.user.findUnique.mockImplementation(async ({ where, select }: any) => {
      // When pushUser loads tokens, it selects language/deviceTokens
      if (select?.deviceTokens) {
        return { language: "fr", deviceTokens: [] };
      }
      // Otherwise it's getUser() / id lookup
      return makeUser({ id: where.id });
    });
  });

  it("grantHearts caps at MAX_HEARTS (5) and clears lastHeartLossAt at cap", async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce(makeUser({ hearts: 4, lastHeartLossAt: new Date("2026-01-01T00:00:00Z") }));
    prismaMock.user.update.mockImplementation(async ({ data }: any) => makeUser({ ...data, hearts: data.hearts }));

    const result = await grantHearts("u1", 3);

    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: {
        hearts: 5, // capped (4+3 => 5)
        lastHeartLossAt: null, // at cap => null
      },
    });
    expect(result.hearts).toBe(5);
    // pending gift + push attempted
    expect(prismaMock.pendingGift.create).toHaveBeenCalledWith({ data: { userId: "u1", kind: "hearts", amount: 3 } });
  });

  it("grantGems increments gems and writes a ledger transaction atomically", async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce(makeUser({ id: "u1", gems: 100 }));
    const updatedUser = makeUser({ id: "u1", gems: 160 });
    prismaMock.user.update.mockResolvedValueOnce(updatedUser);
    prismaMock.gemTransaction.create.mockResolvedValueOnce({ id: "gt1" });

    const result = await grantGems("u1", 60);

    expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { gems: { increment: 60 } },
    });
    expect(prismaMock.gemTransaction.create).toHaveBeenCalledWith({
      data: { userId: "u1", amount: 60, reason: "admin_grant", ref: null },
    });
    expect(result.gems).toBe(160);
    expect(prismaMock.pendingGift.create).toHaveBeenCalledWith({ data: { userId: "u1", kind: "gems", amount: 60 } });
  });

  it("grantPremium sets isPremium and premiumUntil (lifetime uses sentinel)", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-01T00:00:00.000Z"));
    prismaMock.user.findUnique.mockResolvedValueOnce(makeUser({ id: "u1", isPremium: false }));
    prismaMock.user.update.mockImplementation(async ({ data }: any) => makeUser({ ...data }));

    const result = await grantPremium("u1", "lifetime");
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: {
        isPremium: true,
        premiumUntil: new Date("2999-01-01T00:00:00.000Z"),
        personalPremiumUntil: new Date("2999-01-01T00:00:00.000Z"),
      },
    });
    expect(result.isPremium).toBe(true);
    expect(new Date(result.premiumUntil as any).toISOString()).toBe("2999-01-01T00:00:00.000Z");
    vi.useRealTimers();
  });

  it("revokeGrantedPremium is a no-op when user already not premium", async () => {
    const user = makeUser({ id: "u1", isPremium: false, premiumUntil: null });
    prismaMock.user.findUnique.mockResolvedValueOnce(user);

    const result = await revokeGrantedPremium("u1");

    expect(prismaMock.transaction.findFirst).not.toHaveBeenCalled();
    expect(prismaMock.user.update).not.toHaveBeenCalled();
    expect(result.isPremium).toBe(false);
  });

  it("revokeGrantedPremium is a no-op when a paid premium transaction exists", async () => {
    const user = makeUser({ id: "u1", isPremium: true, premiumUntil: new Date("2099-01-01T00:00:00.000Z") });
    prismaMock.user.findUnique.mockResolvedValueOnce(user);
    prismaMock.transaction.findFirst.mockResolvedValueOnce({ id: "tx_paid" });

    const result = await revokeGrantedPremium("u1");

    expect(prismaMock.transaction.findFirst).toHaveBeenCalledWith({
      where: { userId: "u1", type: "premium_subscription", statut: "success" },
      select: { id: true },
    });
    expect(prismaMock.user.update).not.toHaveBeenCalled();
    expect(result.isPremium).toBe(true);
  });

  it("revokeGrantedPremium revokes when premium is granted (no paid tx)", async () => {
    const user = makeUser({ id: "u1", isPremium: true, premiumUntil: new Date("2099-01-01T00:00:00.000Z") });
    prismaMock.user.findUnique.mockResolvedValueOnce(user);
    prismaMock.transaction.findFirst.mockResolvedValueOnce(null);
    prismaMock.user.update.mockImplementation(async ({ data }: any) => makeUser({ ...user, ...data }));

    const result = await revokeGrantedPremium("u1");

    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { isPremium: false, premiumUntil: null, personalPremiumUntil: null },
    });
    expect(result.isPremium).toBe(false);
    expect(result.premiumUntil).toBeNull();
  });
});
