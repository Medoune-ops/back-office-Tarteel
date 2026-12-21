import { NextRequest } from "next/server";
import { withApi, optionsCors, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { listUsers } from "@/modules/admin-users/users.service";
import { listUsersQuerySchema } from "@/modules/admin-users/users.schemas";

export const OPTIONS = optionsCors();

export const GET = withApi(async ({ req }: { req: NextRequest }) => {
  await requireAdminPermission(req, "users", "view");
  const query = listUsersQuerySchema.parse(Object.fromEntries(req.nextUrl.searchParams.entries()));
  return ok(await listUsers(query));
});
