import { NextRequest } from "next/server";
import { withApi, optionsCors, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { getThread } from "@/modules/admin-support/support.service";

export const OPTIONS = optionsCors();

export const GET = withApi(async ({ req, params }: { req: NextRequest; params: Record<string, string> }) => {
  await requireAdminPermission(req, "users", "view");
  return ok(await getThread(params.userId));
});
