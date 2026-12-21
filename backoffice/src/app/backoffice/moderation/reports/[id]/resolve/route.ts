import { NextRequest } from "next/server";
import { withApi, optionsCors, readJson, ok } from "@/lib/http";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/admin-auth";
import { resolveReport } from "@/modules/admin-moderation/moderation.service";

const schema = z
  .object({
    action: z.enum(["dismiss", "disable_friends", "ban"]),
    note: z.string().trim().max(500).optional(),
  })
  .strict();

export const OPTIONS = optionsCors();

export const POST = withApi(async ({ req, params }: { req: NextRequest; params: Record<string, string> }) => {
  const ctx = await requireAdminPermission(req, "moderation", "edit");
  const body = await readJson(req, schema);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  return ok(await resolveReport(params.id, body.action, body.note, ctx.adminUserId, ip));
});
