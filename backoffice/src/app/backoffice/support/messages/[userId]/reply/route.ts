import { NextRequest } from "next/server";
import { withApi, optionsCors, readJson, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { replySchema } from "@/modules/admin-support/support.schemas";
import { reply } from "@/modules/admin-support/support.service";

export const OPTIONS = optionsCors();

export const POST = withApi(async ({ req, params }: { req: NextRequest; params: Record<string, string> }) => {
  await requireAdminPermission(req, "users", "edit");
  const body = await readJson(req, replySchema);
  return ok(await reply(params.userId, body.message), 201);
});
