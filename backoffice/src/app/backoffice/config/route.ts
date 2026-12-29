import { NextRequest } from "next/server";
import { withApi, optionsCors, readJson, ok } from "@/lib/http";
import { requireAdminPermission } from "@/lib/admin-auth";
import { patchConfigSchema } from "@/modules/admin-config/config.schemas";
import { getBackofficeConfig, patchConfig } from "@/modules/admin-config/config.service";
import { rateLimitAdminAction } from "@/lib/rate-limit";

export const OPTIONS = optionsCors();

export const GET = withApi(async ({ req }: { req: NextRequest }) => {
  await requireAdminPermission(req, "monetization", "view");
  return ok(await getBackofficeConfig());
});

export const PATCH = withApi(async ({ req }: { req: NextRequest }) => {
  const ctx = await requireAdminPermission(req, "monetization", "edit");
  await rateLimitAdminAction("config", ctx.adminUserId);
  const body = await readJson(req, patchConfigSchema);
  return ok(await patchConfig(body));
});
