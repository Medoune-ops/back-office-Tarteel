import { NextRequest } from "next/server";
import { withApi, optionsCors, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { revokeGrantedPremium } from "@/modules/admin-users/users.service";

export const OPTIONS = optionsCors();

export const POST = withApi(async ({ req, params }: { req: NextRequest; params: Record<string, string> }) => {
  await requireAdminPermission(req, "users", "edit");
  return ok(await revokeGrantedPremium(params.id));
});
