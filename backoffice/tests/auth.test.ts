import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const prismaMock = vi.hoisted(() => ({
  adminUser: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
  },
  adminRefreshToken: {
    create: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  adminActivityLog: {
    create: vi.fn(),
  },
  adminPermission: {
    findUnique: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

vi.mock("@/lib/jwt", async () => {
  const actual = await vi.importActual<typeof import("@/lib/jwt")>("@/lib/jwt");
  return {
    ...actual,
    signAdminAccessToken: vi.fn(async (claims: { sub: string; isOwner: boolean }) => `access.${claims.sub}.${claims.isOwner ? "owner" : "member"}`),
    verifyAdminAccessToken: vi.fn(async (token: string) => {
      if (token === "valid-owner") return { sub: "admin_owner", isOwner: true };
      if (token === "valid-member") return { sub: "admin_member", isOwner: false };
      if (token === "expired") {
        const e: any = new Error("expired");
        e.code = "ERR_JWT_EXPIRED";
        e.name = "JWTExpired";
        throw e;
      }
      throw new Error("invalid token");
    }),
  };
});

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: vi.fn(),
  clientIp: vi.fn(() => "127.0.0.1"),
}));

import { hashPassword, hashToken } from "@/lib/crypto";
import { POST as loginPOST } from "@/app/backoffice/auth/login/route";
import { POST as refreshPOST } from "@/app/backoffice/auth/refresh/route";
import { requireAdminPermission, authenticateAdmin } from "@/lib/admin-auth";
import { AppError } from "@/lib/errors";

function jsonReq(url: string, body: unknown, headers?: Record<string, string>) {
  return new NextRequest(url, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", ...(headers ?? {}) },
  });
}

describe("auth login/refresh/rotation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.$transaction.mockImplementation(async (ops: any) => {
      if (Array.isArray(ops)) return Promise.all(ops);
      return ops(prismaMock);
    });
  });

  it("logs in with valid credentials and issues tokens", async () => {
    const passwordHash = await hashPassword("secret123");
    prismaMock.adminUser.findUnique.mockResolvedValue({
      id: "admin_1",
      email: "owner@example.com",
      displayName: "Owner",
      isOwner: true,
      disabledAt: null,
      passwordHash,
    });
    prismaMock.adminRefreshToken.create.mockResolvedValue({ id: "rt1" });
    prismaMock.adminActivityLog.create.mockResolvedValue({ id: "log1" });

    const res = await loginPOST(
      jsonReq("http://localhost/api/backoffice/auth/login", {
        email: "OWNER@example.com",
        password: "secret123",
        deviceId: "dev-1",
      }) as any,
      { params: Promise.resolve({}) } as any,
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.admin.email).toBe("owner@example.com");
    expect(body.admin).not.toHaveProperty("passwordHash");
    expect(body.accessToken).toBe("access.admin_1.owner");
    expect(typeof body.refreshToken).toBe("string");
    expect(body.refreshToken.length).toBeGreaterThan(20);

    const createArg = prismaMock.adminRefreshToken.create.mock.calls[0][0];
    expect(createArg.data.adminUserId).toBe("admin_1");
    expect(createArg.data.deviceId).toBe("dev-1");
    expect(createArg.data.tokenHash).toBe(hashToken(body.refreshToken));
    expect(createArg.data.tokenHash).not.toBe(body.refreshToken);
  });

  it("rejects invalid credentials", async () => {
    prismaMock.adminUser.findUnique.mockResolvedValue({
      id: "admin_1",
      email: "owner@example.com",
      displayName: "Owner",
      isOwner: true,
      disabledAt: null,
      passwordHash: await hashPassword("secret123"),
    });

    const res = await loginPOST(
      jsonReq("http://localhost/api/backoffice/auth/login", {
        email: "owner@example.com",
        password: "wrong",
        deviceId: "dev-1",
      }) as any,
      { params: Promise.resolve({}) } as any,
    );
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("rotates refresh token: revokes old hash and creates replacement", async () => {
    const oldRefresh = "old-refresh-token";
    const oldHash = hashToken(oldRefresh);
    const future = new Date(Date.now() + 24 * 3600 * 1000);

    prismaMock.adminRefreshToken.findUnique.mockResolvedValue({
      id: "rt_old",
      adminUserId: "admin_1",
      tokenHash: oldHash,
      deviceId: "dev-1",
      expiresAt: future,
      revokedAt: null,
    });
    prismaMock.adminUser.findUnique.mockResolvedValue({
      id: "admin_1", email: "owner@example.com", displayName: "Owner", isOwner: true, disabledAt: null, passwordHash: "hash",
    });
    prismaMock.adminRefreshToken.update.mockResolvedValue({});
    prismaMock.adminRefreshToken.create.mockResolvedValue({});

    const res = await refreshPOST(
      jsonReq("http://localhost/api/backoffice/auth/refresh", {
        refreshToken: oldRefresh,
        deviceId: "dev-1",
      }) as any,
      { params: Promise.resolve({}) } as any,
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.accessToken).toBe("access.admin_1.owner");
    expect(body.refreshToken).not.toBe(oldRefresh);

    const updateArg = prismaMock.adminRefreshToken.update.mock.calls[0][0];
    expect(updateArg.where).toEqual({ id: "rt_old" });
    expect(updateArg.data.revokedAt).toBeInstanceOf(Date);

    const createArg = prismaMock.adminRefreshToken.create.mock.calls[0][0];
    expect(createArg.data.tokenHash).toBe(hashToken(body.refreshToken));
  });

  it("rejects refresh when token is revoked/expired/device-mismatch/missing", async () => {
    const oldRefresh = "old-refresh-token";
    const oldHash = hashToken(oldRefresh);
    const base = {
      id: "rt_old",
      adminUserId: "admin_1",
      tokenHash: oldHash,
      deviceId: "dev-1",
      expiresAt: new Date(Date.now() + 24 * 3600 * 1000),
      revokedAt: null,
    };

    prismaMock.adminRefreshToken.findUnique.mockResolvedValueOnce({ ...base, revokedAt: new Date() });
    let res = await refreshPOST(jsonReq("http://localhost/api/backoffice/auth/refresh", { refreshToken: oldRefresh, deviceId: "dev-1" }) as any, { params: Promise.resolve({}) } as any);
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe("TOKEN_REVOKED");

    prismaMock.adminRefreshToken.findUnique.mockResolvedValueOnce({ ...base, expiresAt: new Date(Date.now() - 1000) });
    res = await refreshPOST(jsonReq("http://localhost/api/backoffice/auth/refresh", { refreshToken: oldRefresh, deviceId: "dev-1" }) as any, { params: Promise.resolve({}) } as any);
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe("TOKEN_EXPIRED");

    prismaMock.adminRefreshToken.findUnique.mockResolvedValueOnce({ ...base, deviceId: "other-device" });
    res = await refreshPOST(jsonReq("http://localhost/api/backoffice/auth/refresh", { refreshToken: oldRefresh, deviceId: "dev-1" }) as any, { params: Promise.resolve({}) } as any);
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe("UNAUTHENTICATED");

    prismaMock.adminRefreshToken.findUnique.mockResolvedValueOnce(null);
    res = await refreshPOST(jsonReq("http://localhost/api/backoffice/auth/refresh", { refreshToken: oldRefresh, deviceId: "dev-1" }) as any, { params: Promise.resolve({}) } as any);
    expect(res.status).toBe(401);
  });
});

describe("permission guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("authenticateAdmin trusts JWT claims and returns TOKEN_EXPIRED for expired token", async () => {
    const okReq = new NextRequest("http://localhost/x", { headers: { authorization: "Bearer valid-owner" } });
    await expect(authenticateAdmin(okReq)).resolves.toEqual({ adminUserId: "admin_owner", isOwner: true });

    const expiredReq = new NextRequest("http://localhost/x", { headers: { authorization: "Bearer expired" } });
    await expect(authenticateAdmin(expiredReq)).rejects.toMatchObject({ code: "TOKEN_EXPIRED", status: 401 });
  });

  it("requireAdminPermission allows owner without DB permission lookup", async () => {
    const req = new NextRequest("http://localhost/x", { headers: { authorization: "Bearer valid-owner" } });
    const ctx = await requireAdminPermission(req, "users", "edit");
    expect(ctx).toEqual({ adminUserId: "admin_owner", isOwner: true });
    expect(prismaMock.adminPermission.findUnique).not.toHaveBeenCalled();
  });

  it("requireAdminPermission allows member with required permission", async () => {
    prismaMock.adminPermission.findUnique.mockResolvedValue({ canView: true, canEdit: true });
    const req = new NextRequest("http://localhost/x", { headers: { authorization: "Bearer valid-member" } });
    const ctx = await requireAdminPermission(req, "users", "edit");
    expect(ctx).toEqual({ adminUserId: "admin_member", isOwner: false });
    expect(prismaMock.adminPermission.findUnique).toHaveBeenCalledWith({
      where: { adminUserId_module: { adminUserId: "admin_member", module: "users" } },
    });
  });

  it("requireAdminPermission rejects missing/insufficient permission", async () => {
    prismaMock.adminPermission.findUnique.mockResolvedValue({ canView: true, canEdit: false });
    const req = new NextRequest("http://localhost/x", { headers: { authorization: "Bearer valid-member" } });
    await expect(requireAdminPermission(req, "users", "edit")).rejects.toBeInstanceOf(AppError);
    await expect(requireAdminPermission(req, "users", "edit")).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
  });
});
