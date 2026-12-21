import { NextRequest } from "next/server";
import { withApi, optionsCors, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { listTransactions } from "@/modules/admin-monetisation/monetisation.service";

export const OPTIONS = optionsCors();

export const GET = withApi(async ({ req }: { req: NextRequest }) => {
  await requireAdminPermission(req, "monetization", "view");
  const sp = req.nextUrl.searchParams;
  const type = sp.get("type") || "all";
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(sp.get("pageSize") || "20", 10) || 20));
  return ok(await listTransactions({ type, page, pageSize }));
});
