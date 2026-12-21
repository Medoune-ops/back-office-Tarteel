import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";

const dbUrl = process.env.INTEGRATION_DATABASE_URL;
const shouldRun = !!dbUrl;
const describeIf = shouldRun ? describe : describe.skip;

describeIf("integration (real Postgres)", () => {
  const prisma = new PrismaClient({ datasources: { db: { url: dbUrl! } } });

  beforeAll(async () => {
    process.env.DATABASE_URL = dbUrl!;
    process.env.JWT_ADMIN_ACCESS_SECRET = process.env.JWT_ADMIN_ACCESS_SECRET || "integration-admin-secret-1234567890";
    process.env.ADMIN_ACCESS_TOKEN_TTL = "15m";
    process.env.ADMIN_REFRESH_TOKEN_TTL_DAYS = "14";
    process.env.CORS_ORIGINS = "http://localhost:3000";
    process.env.NODE_ENV = "test";

    // Clean tables used by backoffice scenarios (order matters for FKs).
    await prisma.$executeRawUnsafe(`
      DO $$ DECLARE r RECORD;
      BEGIN
        FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname='public') LOOP
          EXECUTE 'TRUNCATE TABLE ' || quote_ident(r.tablename) || ' RESTART IDENTITY CASCADE';
        END LOOP;
      END $$;
    `);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("auth + permissions + grants + support reply + config patch + moderation resolve", async () => {
    const { hashPassword } = await import("@/lib/crypto");
    const auth = await import("@/modules/admin-auth/auth.service");
    const users = await import("@/modules/admin-users/users.service");
    const support = await import("@/modules/admin-support/support.service");
    const config = await import("@/modules/admin-config/config.service");
    const moderation = await import("@/modules/admin-moderation/moderation.service");
    const { requireAdminPermission } = await import("@/lib/admin-auth");
    const { signAdminAccessToken } = await import("@/lib/jwt");

    const owner = await prisma.adminUser.create({
      data: { email: "owner@test.local", passwordHash: await hashPassword("secret123"), displayName: "Owner", isOwner: true },
    });
    const member = await prisma.adminUser.create({
      data: { email: "member@test.local", passwordHash: await hashPassword("secret123"), displayName: "Member", isOwner: false },
    });
    await prisma.adminPermission.create({ data: { adminUserId: member.id, module: "users", canView: true, canEdit: false } });

    const login = await auth.login({ email: "owner@test.local", password: "secret123", deviceId: "dev-1" } as any);
    expect(login.admin.email).toBe("owner@test.local");
    expect(login.accessToken).toBeTruthy();
    expect(login.refreshToken).toBeTruthy();

    const refreshed = await auth.refresh({ refreshToken: login.refreshToken, deviceId: "dev-1" } as any);
    expect(refreshed.accessToken).toBeTruthy();
    expect(refreshed.refreshToken).not.toBe(login.refreshToken);

    const memberToken = await signAdminAccessToken({ sub: member.id, isOwner: false });
    const reqView = new Request("http://localhost/x", { headers: { authorization: `Bearer ${memberToken}` } }) as any;
    const reqEdit = new Request("http://localhost/x", { headers: { authorization: `Bearer ${memberToken}` } }) as any;
    await expect(requireAdminPermission(reqView, "users" as any, "view")).resolves.toMatchObject({ adminUserId: member.id });
    await expect(requireAdminPermission(reqEdit, "users" as any, "edit")).rejects.toMatchObject({ code: "FORBIDDEN" });

    const user = await prisma.user.create({ data: { email: "u@test.local", displayName: "User", avatarInitials: "U", hearts: 3, gems: 10 } as any });

    const gems = await users.grantGems(user.id, { amount: 5 } as any);
    expect(gems.gems).toBe(15);
    const ledger = await prisma.gemTransaction.findMany({ where: { userId: user.id } });
    expect(ledger.length).toBe(1);
    expect(ledger[0].amount).toBe(5);
    expect(ledger[0].reason).toBe("admin_grant");

    await prisma.supportMessage.create({ data: { userId: user.id, message: "help", fromAdmin: false } as any });
    const reply = await support.reply(user.id, "ok");
    expect(reply.id).toBeTruthy();
    const thread = await support.getThread(user.id);
    expect(thread.messages.length).toBe(2);
    expect(thread.messages[1].fromAdmin).toBe(true);

    const patched = await config.patchConfig({ paymentsEnabled: true, premiumMonthlyPriceEur: 6.99 } as any);
    expect(patched.paymentsEnabled).toBe(true);
    expect(patched.pricing.premiumMonthlyPriceEur).toBe(6.99);

    const reporter = await prisma.user.create({ data: { email: "r@test.local", displayName: "Reporter" } as any });
    const report = await prisma.report.create({
      data: { reporterId: reporter.id, targetUserId: user.id, targetKind: "user", targetRef: user.id, reason: "spam", status: "open" } as any,
    });
    const resolved = await moderation.resolveReport(report.id, "dismiss", "ok", owner.id, "127.0.0.1");
    expect((resolved as any).status).toBe("reviewed");
  });
});
