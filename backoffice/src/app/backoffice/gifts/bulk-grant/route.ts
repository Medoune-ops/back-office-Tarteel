import { NextRequest } from "next/server";
import { withApi, optionsCors, readJson, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { bulkGrantSchema } from "@/modules/admin-users/users.schemas";
import { bulkGrant } from "@/modules/admin-users/users.service";
import { rateLimitAdminAction } from "@/lib/rate-limit";

export const OPTIONS = optionsCors();

export const POST = withApi(async ({ req }: { req: NextRequest }) => {
  const ctx = await requireAdminPermission(req, "users", "edit");
  await rateLimitAdminAction("grantsBulk", ctx.adminUserId);
  const body = await readJson(req, bulkGrantSchema);
  return ok(await bulkGrant(body));
});
