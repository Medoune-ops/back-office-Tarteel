import { NextRequest } from "next/server";
import { withApi, optionsCors, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { moderationSummary } from "@/modules/admin-moderation/moderation.service";

export const OPTIONS = optionsCors();

export const GET = withApi(async ({ req }: { req: NextRequest }) => {
  await requireAdminPermission(req, "moderation", "view");
  return ok(await moderationSummary());
});
