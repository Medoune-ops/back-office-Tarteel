import { NextRequest } from "next/server";
import { err } from "./errors";
import { verifyAdminAccessToken } from "./jwt";
import type { AdminAuthContext } from "@/types/admin";
import type { AdminModule } from "@prisma/client";
import { prisma } from "./db";

export function getBearer(req: NextRequest): string | null {
  const h = req.headers.get("authorization") || req.headers.get("Authorization");
  if (!h) return null;
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m?.[1]?.trim() || null;
}

/**
 * Mirrors Fastify plugins/adminAuth.ts: verify the token, trust its claims,
 * attach adminAuth. No DB round-trip on every request (same as Fastify).
 */
export async function authenticateAdmin(req: NextRequest): Promise<AdminAuthContext> {
  const header = req.headers.get("authorization");
  if (!header || !/^Bearer\s/i.test(header)) {
    throw err(401, "UNAUTHENTICATED", "Invalid or missing admin access token");
  }
  const token = header.slice(header.indexOf(" ") + 1).trim();
  try {
    const claims = await verifyAdminAccessToken(token);
    return { adminUserId: claims.sub, isOwner: claims.isOwner };
  } catch (e) {
    const expired = (e as { code?: string; name?: string })?.code === "ERR_JWT_EXPIRED" || (e as { name?: string })?.name === "JWTExpired";
    throw expired
      ? err(401, "TOKEN_EXPIRED", "Admin access token expired")
      : err(401, "UNAUTHENTICATED", "Invalid or missing admin access token");
  }
}

/** Used only by the public /config route; never throws. */
export async function optionalAdmin(req: NextRequest): Promise<AdminAuthContext | null> {
  try {
    return await authenticateAdmin(req);
  } catch {
    return null;
  }
}

export async function requireAdminOwner(req: NextRequest): Promise<AdminAuthContext> {
  const ctx = await authenticateAdmin(req);
  if (!ctx.isOwner) throw err(403, "FORBIDDEN", "Owner privileges required");
  return ctx;
}

export async function requireAdminPermission(
  req: NextRequest,
  module: AdminModule,
  level: "view" | "edit",
): Promise<AdminAuthContext> {
  const ctx = await authenticateAdmin(req);
  if (ctx.isOwner) return ctx;
  const perm = await prisma.adminPermission.findUnique({
    where: { adminUserId_module: { adminUserId: ctx.adminUserId, module } },
  });
  const allowed = level === "view" ? (perm?.canView ?? false) : (perm?.canEdit ?? false);
  if (!allowed) throw err(403, "FORBIDDEN", `Missing '${level}' permission on module '${module}'`);
  return ctx;
}
