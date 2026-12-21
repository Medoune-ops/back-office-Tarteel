import type { AdminModule } from "@prisma/client";
import { err } from "@/lib/errors";
import { addDays, generateRefreshToken, hashPassword, hashToken, verifyPassword } from "@/lib/crypto";
import { signAdminAccessToken } from "@/lib/jwt";
import { env } from "@/lib/env";
import type { InviteInput, LoginInput, RefreshInput } from "./auth.schemas";
import { adminAuthRepository } from "./auth.repository";

export function sanitizeAdminUser<T extends { passwordHash?: string }>(u: T): Omit<T, "passwordHash"> {
  const { passwordHash: _ph, ...rest } = u;
  return rest;
}

async function issueTokens(admin: { id: string; isOwner: boolean }, deviceId: string) {
  const accessToken = await signAdminAccessToken({ sub: admin.id, isOwner: admin.isOwner });
  const refreshToken = generateRefreshToken();
  const tokenHash = hashToken(refreshToken);
  const refreshExpiresAt = addDays(new Date(), env().ADMIN_REFRESH_TOKEN_TTL_DAYS);
  await adminAuthRepository.createRefreshToken({ adminUserId: admin.id, tokenHash, deviceId, expiresAt: refreshExpiresAt });
  return { accessToken, refreshToken, refreshExpiresAt };
}

export async function login(input: LoginInput, ipAddress?: string | null) {
  const admin = await adminAuthRepository.findByEmail(input.email);
  if (!admin) throw err(401, "INVALID_CREDENTIALS", "Invalid email or password");
  const ok = await verifyPassword(admin.passwordHash, input.password);
  if (!ok) throw err(401, "INVALID_CREDENTIALS", "Invalid email or password");
  if (admin.disabledAt) throw err(403, "ADMIN_ACCOUNT_DISABLED", "This account has been disabled");

  const tokens = await issueTokens(admin, input.deviceId);
  await adminAuthRepository.logActivity({ adminUserId: admin.id, action: "login", ipAddress: ipAddress ?? null });
  return { admin: sanitizeAdminUser(admin), ...tokens };
}

export async function refresh(input: RefreshInput) {
  const tokenHash = hashToken(input.refreshToken);
  const record = await adminAuthRepository.findRefreshByHash(tokenHash);
  if (!record) throw err(401, "UNAUTHENTICATED", "Unknown refresh token");
  if (record.deviceId !== input.deviceId) throw err(401, "UNAUTHENTICATED", "Refresh token does not match device");
  if (record.revokedAt) throw err(401, "TOKEN_REVOKED", "Session was revoked");
  if (record.expiresAt.getTime() <= Date.now()) throw err(401, "TOKEN_EXPIRED", "Session expired, please sign in again");

  const admin = await adminAuthRepository.findById(record.adminUserId);
  if (!admin || admin.disabledAt) throw err(401, "UNAUTHENTICATED", "Account no longer active");

  await adminAuthRepository.revokeRefreshToken(record.id, new Date());
  const tokens = await issueTokens(admin, record.deviceId);
  return { admin: sanitizeAdminUser(admin), ...tokens };
}

export async function logout(opts: {
  refreshToken?: string;
  deviceId?: string;
  allDevices?: boolean;
  adminUserId?: string | null;
}) {
  const now = new Date();
  const { refreshToken, deviceId, allDevices, adminUserId } = opts;
  if (refreshToken) {
    const record = await adminAuthRepository.findRefreshByHash(hashToken(refreshToken));
    if (record && !record.revokedAt) {
      await adminAuthRepository.revokeRefreshToken(record.id, now);
    }
  } else if (adminUserId) {
    if (allDevices) {
      await adminAuthRepository.revokeAll(adminUserId, now);
    } else if (deviceId) {
      await adminAuthRepository.revokeByDevice(adminUserId, deviceId, now);
    }
  }
  if (adminUserId) {
    await adminAuthRepository.logActivity({ adminUserId, action: "logout" });
  }
}

export async function changePassword(adminUserId: string, currentPassword: string, newPassword: string) {
  const admin = await adminAuthRepository.findById(adminUserId);
  if (!admin) throw err(401, "UNAUTHENTICATED", "Account not found");
  const ok = await verifyPassword(admin.passwordHash, currentPassword);
  if (!ok) throw err(401, "INVALID_CREDENTIALS", "Current password is incorrect");
  const passwordHash = await hashPassword(newPassword);
  // sequential operations (same effect as Fastify): update password, revoke sessions, log
  await adminAuthRepository.updatePassword(adminUserId, passwordHash);
  await adminAuthRepository.revokeAll(adminUserId, new Date());
  await adminAuthRepository.logActivity({ adminUserId, action: "account.password_changed" });
  return { ok: true as const };
}

export async function listTeam() {
  const members = await adminAuthRepository.listActiveMembers();
  return { members: members.map(sanitizeAdminUser) };
}

export async function inviteMember(input: InviteInput, ownerId: string) {
  const existing = await adminAuthRepository.findByEmail(input.email);
  if (existing) throw err(409, "ADMIN_EMAIL_TAKEN", "An account already uses this email");
  const passwordHash = await hashPassword(input.password);
  const admin = await adminAuthRepository.createAdmin({
    email: input.email,
    passwordHash,
    displayName: input.displayName,
    isOwner: false,
  });
  await adminAuthRepository.replacePermissions(
    admin.id,
    input.permissions.map((p) => ({ module: p.module as AdminModule, canView: p.canView, canEdit: p.canEdit })),
  );
  await adminAuthRepository.logActivity({
    adminUserId: ownerId,
    action: "team.member_invited",
    metadata: { targetAdminId: admin.id, email: admin.email },
  });
  return sanitizeAdminUser(admin);
}

export async function resetMemberPassword(targetId: string, newPassword: string, ownerId: string) {
  const target = await adminAuthRepository.findById(targetId);
  if (!target) throw err(404, "NOT_FOUND", "Member not found");
  const passwordHash = await hashPassword(newPassword);
  await adminAuthRepository.updatePassword(targetId, passwordHash);
  await adminAuthRepository.revokeAll(targetId, new Date());
  await adminAuthRepository.logActivity({
    adminUserId: ownerId,
    action: "team.password_reset",
    metadata: { targetAdminId: targetId, targetEmail: target.email },
  });
  return { ok: true as const };
}

export async function updateMemberPermissions(
  targetId: string,
  permissions: { module: AdminModule; canView: boolean; canEdit: boolean }[],
  ownerId: string,
) {
  const target = await adminAuthRepository.findById(targetId);
  if (!target) throw err(404, "NOT_FOUND", "Member not found");
  if (target.isOwner) throw err(403, "FORBIDDEN", "The owner's access cannot be restricted");
  await adminAuthRepository.replacePermissions(targetId, permissions);
  await adminAuthRepository.logActivity({
    adminUserId: ownerId,
    action: "team.permissions_updated",
    metadata: { targetAdminId: targetId },
  });
  return { ok: true as const };
}

export async function getActivityLog(memberId?: string) {
  const logs = await adminAuthRepository.listActivity(memberId);
  return { logs };
}
