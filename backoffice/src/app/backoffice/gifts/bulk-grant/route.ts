import { NextRequest } from "next/server";
import { withApi, optionsCors, readJson, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { bulkGrantSchema } from "@/modules/admin-users/users.schemas";
import { bulkGrant } from "@/modules/admin-users/users.service";

export const OPTIONS = optionsCors();

export const POST = withApi(async ({ req }: { req: NextRequest }) => {
  await requireAdminPermission(req, "users", "edit");
  const body = await readJson(req, bulkGrantSchema);
  return ok(await bulkGrant(body));
});
