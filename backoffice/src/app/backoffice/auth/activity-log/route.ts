import { NextRequest } from "next/server";
import { withApi, optionsCors, ok } from "@/lib/http";
import { getActivityLog } from "@/modules/admin-auth/auth.service";
import { requireAdminOwner } from "@/lib/admin-auth";

export const OPTIONS = optionsCors();

export const GET = withApi(async ({ req }: { req: NextRequest }) => {
  await requireAdminOwner(req);
  const memberId = req.nextUrl.searchParams.get("memberId") || undefined;
  return ok(await getActivityLog(memberId));
});
