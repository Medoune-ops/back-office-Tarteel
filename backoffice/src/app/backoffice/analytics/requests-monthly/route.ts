import { NextRequest } from "next/server";
import { withApi, optionsCors, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { requestsMonthly } from "@/modules/admin-analytics/analytics.service";

export const OPTIONS = optionsCors();

export const GET = withApi(async ({ req }: { req: NextRequest }) => {
  await requireAdminPermission(req, "analytics", "view");
  const raw = parseInt(req.nextUrl.searchParams.get("months") || "12", 10);
  const months = Math.min(36, Math.max(1, raw || 12));
  return ok(await requestsMonthly(months));
});
