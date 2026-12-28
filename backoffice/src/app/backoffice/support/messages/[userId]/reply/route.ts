import { NextRequest } from "next/server";
import { withApi, optionsCors, readJson, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { replySchema } from "@/modules/admin-support/support.schemas";
import { reply } from "@/modules/admin-support/support.service";
import { rateLimitAdminAction } from "@/lib/rate-limit";

export const OPTIONS = optionsCors();

export const POST = withApi(async ({ req, params }: { req: NextRequest; params: Record<string, string> }) => {
  const ctx = await requireAdminPermission(req, "users", "edit");
  await rateLimitAdminAction("supportReply", ctx.adminUserId);
  const body = await readJson(req, replySchema);
  return ok(await reply(params.userId, body.message), 201);
});
