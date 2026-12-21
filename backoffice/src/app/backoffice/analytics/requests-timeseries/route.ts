import { NextRequest } from "next/server";
import { withApi, optionsCors, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { requestsTimeseries } from "@/modules/admin-analytics/analytics.service";

export const OPTIONS = optionsCors();

export const GET = withApi(async ({ req }: { req: NextRequest }) => {
  await requireAdminPermission(req, "analytics", "view");
  const raw = parseInt(req.nextUrl.searchParams.get("days") || "30", 10);
  const days = Math.min(365, Math.max(1, raw || 30));
  return ok(await requestsTimeseries(days));
});
