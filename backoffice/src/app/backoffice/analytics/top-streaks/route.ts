import { NextRequest } from "next/server";
import { withApi, optionsCors, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { topStreaks } from "@/modules/admin-analytics/analytics.service";

export const OPTIONS = optionsCors();

export const GET = withApi(async ({ req }: { req: NextRequest }) => {
  await requireAdminPermission(req, "analytics", "view");
  const raw = parseInt(req.nextUrl.searchParams.get("limit") || "5", 10);
  const limit = Math.min(50, Math.max(1, raw || 5));
  return ok(await topStreaks(limit));
});
