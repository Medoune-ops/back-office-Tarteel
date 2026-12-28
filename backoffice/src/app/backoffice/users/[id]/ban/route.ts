import { NextRequest } from "next/server";
import { withApi, optionsCors, readJson, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { banSchema } from "@/modules/admin-users/users.schemas";
import { banUser } from "@/modules/admin-users/users.service";
import { rateLimitAdminAction } from "@/lib/rate-limit";

export const OPTIONS = optionsCors();

export const POST = withApi(async ({ req, params }: { req: NextRequest; params: Record<string, string> }) => {
  const ctx = await requireAdminPermission(req, "users", "edit");
  await rateLimitAdminAction("userBan", ctx.adminUserId);
  const body = await readJson(req, banSchema);
  return ok(await banUser(params.id, body));
});
