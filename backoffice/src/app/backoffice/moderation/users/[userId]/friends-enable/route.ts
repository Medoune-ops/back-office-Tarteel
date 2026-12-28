import { NextRequest } from "next/server";
import { withApi, optionsCors, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { setFriendsDisabled } from "@/modules/admin-moderation/moderation.service";
import { rateLimitAdminAction } from "@/lib/rate-limit";

export const OPTIONS = optionsCors();

export const POST = withApi(async ({ req, params }: { req: NextRequest; params: Record<string, string> }) => {
  const ctx = await requireAdminPermission(req, "moderation", "edit");
  await rateLimitAdminAction("moderation", ctx.adminUserId);
  return ok(await setFriendsDisabled(params.userId, false, ctx.adminUserId));
});
