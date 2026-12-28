import { NextRequest } from "next/server";
import { withApi, optionsCors, readJson, ok } from "@/lib/http";
import { resetPasswordSchema } from "@/modules/admin-auth/auth.schemas";
import { resetMemberPassword } from "@/modules/admin-auth/auth.service";
import { requireAdminOwner } from "@/lib/admin-auth";
import { rateLimitAdminAction } from "@/lib/rate-limit";

export const OPTIONS = optionsCors();

export const PATCH = withApi(async ({ req, params }: { req: NextRequest; params: Record<string, string> }) => {
  const owner = await requireAdminOwner(req);
  await rateLimitAdminAction("teamAdmin", owner.adminUserId);
  const body = await readJson(req, resetPasswordSchema);
  return ok(await resetMemberPassword(params.id, body.newPassword, owner.adminUserId));
});
