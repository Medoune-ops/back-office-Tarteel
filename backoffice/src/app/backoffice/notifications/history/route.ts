import { NextRequest } from "next/server";
import { withApi, optionsCors, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { history } from "@/modules/admin-notifications/notifications.service";

export const OPTIONS = optionsCors();

export const GET = withApi(async ({ req }: { req: NextRequest }) => {
  await requireAdminPermission(req, "push_announcements", "view");
  const raw = parseInt(req.nextUrl.searchParams.get("limit") || "30", 10);
  return ok(await history(Math.min(100, Math.max(1, raw || 30))));
});
