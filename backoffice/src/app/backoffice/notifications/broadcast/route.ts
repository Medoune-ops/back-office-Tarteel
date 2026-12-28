import { NextRequest } from "next/server";
import { withApi, optionsCors, readJson, ok } from "@/lib/http";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/admin-auth";
import { broadcast } from "@/modules/admin-notifications/notifications.service";
import { rateLimitAdminAction } from "@/lib/rate-limit";

const schema = z
  .object({
    type: z.enum(["feature", "maintenance", "incident", "info"]),
    title: z.string().min(1).max(80),
    message: z.string().min(1).max(200),
    audience: z.enum(["all", "premium", "free"]),
  })
  .strict();

export const OPTIONS = optionsCors();

export const POST = withApi(async ({ req }: { req: NextRequest }) => {
  const ctx = await requireAdminPermission(req, "push_announcements", "edit");
  await rateLimitAdminAction("broadcast", ctx.adminUserId);
  const body = await readJson(req, schema);
  return ok(await broadcast(body, ctx.adminUserId));
});
