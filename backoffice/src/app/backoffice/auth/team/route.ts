import { NextRequest } from "next/server";
import { withApi, optionsCors, ok } from "@/lib/http";
import { listTeam } from "@/modules/admin-auth/auth.service";
import { authenticateAdmin } from "@/lib/admin-auth";

export const OPTIONS = optionsCors();

export const GET = withApi(async ({ req }: { req: NextRequest }) => {
  await authenticateAdmin(req);
  return ok(await listTeam());
});
