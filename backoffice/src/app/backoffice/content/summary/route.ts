import { NextRequest } from "next/server";
import { withApi, optionsCors, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { contentSummary } from "@/modules/admin-content/content.service";

export const OPTIONS = optionsCors();

export const GET = withApi(async ({ req }: { req: NextRequest }) => {
  await requireAdminPermission(req, "content", "view");
  return ok(await contentSummary());
});
