import { NextRequest } from "next/server";
import { withApi, optionsCors, readJson, ok } from "@/lib/http";
import { updatePermissionsSchema } from "@/modules/admin-auth/auth.schemas";
import { updateMemberPermissions } from "@/modules/admin-auth/auth.service";
import { requireAdminOwner } from "@/lib/admin-auth";
import { rateLimitAdminAction } from "@/lib/rate-limit";
import type { AdminModule } from "@prisma/client";

export const OPTIONS = optionsCors();

export const PATCH = withApi(async ({ req, params }: { req: NextRequest; params: Record<string, string> }) => {
  const owner = await requireAdminOwner(req);
  await rateLimitAdminAction("teamAdmin", owner.adminUserId);
  const body = await readJson(req, updatePermissionsSchema);
  return ok(
    await updateMemberPermissions(
      params.id,
      body.permissions.map((p) => ({ module: p.module as AdminModule, canView: p.canView, canEdit: p.canEdit })),
      owner.adminUserId,
    ),
  );
});
