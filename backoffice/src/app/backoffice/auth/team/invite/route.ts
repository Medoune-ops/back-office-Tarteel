import { NextRequest } from "next/server";
import { withApi, optionsCors, readJson, ok } from "@/lib/http";
import { inviteSchema } from "@/modules/admin-auth/auth.schemas";
import { inviteMember } from "@/modules/admin-auth/auth.service";
import { requireAdminOwner } from "@/lib/admin-auth";
import { rateLimitAdminAction } from "@/lib/rate-limit";

export const OPTIONS = optionsCors();

export const POST = withApi(async ({ req }: { req: NextRequest }) => {
  const owner = await requireAdminOwner(req);
  await rateLimitAdminAction("teamAdmin", owner.adminUserId);
  const body = await readJson(req, inviteSchema);
  const member = await inviteMember(body, owner.adminUserId);
  return ok(member, 201);
});
