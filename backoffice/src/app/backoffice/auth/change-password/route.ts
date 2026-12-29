import { NextRequest } from "next/server";
import { withApi, optionsCors, readJson, ok } from "@/lib/http";
import { changePasswordSchema } from "@/modules/admin-auth/auth.schemas";
import { changePassword } from "@/modules/admin-auth/auth.service";
import { authenticateAdmin } from "@/lib/admin-auth";
import { rateLimitAdminAction } from "@/lib/rate-limit";

export const OPTIONS = optionsCors();

export const POST = withApi(async ({ req }: { req: NextRequest }) => {
  const ctx = await authenticateAdmin(req);
  await rateLimitAdminAction("changePassword", ctx.adminUserId);
  const body = await readJson(req, changePasswordSchema);
  const result = await changePassword(ctx.adminUserId, body.currentPassword, body.newPassword);
  return ok(result);
});
