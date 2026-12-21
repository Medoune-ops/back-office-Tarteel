import { NextRequest } from "next/server";
import { withApi, optionsCors, readJson, ok } from "@/lib/http";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/admin-auth";
import { setPublished } from "@/modules/admin-content/content.service";

const schema = z.object({ published: z.boolean() }).strict();
export const OPTIONS = optionsCors();

export const PATCH = withApi(async ({ req, params }: { req: NextRequest; params: Record<string, string> }) => {
  await requireAdminPermission(req, "content", "edit");
  const body = await readJson(req, schema);
  return ok(await setPublished(params.id, body.published));
});
