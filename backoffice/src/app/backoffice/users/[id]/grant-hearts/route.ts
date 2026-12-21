import { NextRequest } from "next/server";
import { withApi, optionsCors, readJson, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { grantHeartsSchema } from "@/modules/admin-users/users.schemas";
import { grantHearts } from "@/modules/admin-users/users.service";

export const OPTIONS = optionsCors();

export const POST = withApi(async ({ req, params }: { req: NextRequest; params: Record<string, string> }) => {
  await requireAdminPermission(req, "users", "edit");
  const body = await readJson(req, grantHeartsSchema);
  return ok(await grantHearts(params.id, body));
});
