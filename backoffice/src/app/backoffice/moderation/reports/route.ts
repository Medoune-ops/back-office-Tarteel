import { NextRequest } from "next/server";
import { withApi, optionsCors, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { listReports } from "@/modules/admin-moderation/moderation.service";

export const OPTIONS = optionsCors();

export const GET = withApi(async ({ req }: { req: NextRequest }) => {
  await requireAdminPermission(req, "moderation", "view");
  const sp = req.nextUrl.searchParams;
  const raw = parseInt(sp.get("limit") || "30", 10);
  return ok(
    await listReports({
      status: sp.get("status") || undefined,
      targetUserId: sp.get("targetUserId") || undefined,
      cursor: sp.get("cursor") || undefined,
      limit: Math.min(100, Math.max(1, raw || 30)),
    }),
  );
});
