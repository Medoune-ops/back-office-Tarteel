import { NextRequest } from "next/server";
import { withApi, optionsCors, ok } from "@/lib/http";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/admin-auth";
import { listThreadsQuerySchema } from "@/modules/admin-support/support.schemas";
import { listThreads } from "@/modules/admin-support/support.service";

export const OPTIONS = optionsCors();

export const GET = withApi(async ({ req }: { req: NextRequest }) => {
  await requireAdminPermission(req, "users", "view");
  const query = listThreadsQuerySchema.parse(Object.fromEntries(req.nextUrl.searchParams.entries()));
  return ok(await listThreads(query));
});
