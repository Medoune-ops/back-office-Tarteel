import { NextRequest } from "next/server";
import { withApi, optionsCors, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { monetisationSummary } from "@/modules/admin-monetisation/monetisation.service";

export const OPTIONS = optionsCors();

export const GET = withApi(async ({ req }: { req: NextRequest }) => {
  await requireAdminPermission(req, "monetization", "view");
  return ok(await monetisationSummary());
});
