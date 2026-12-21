import { NextRequest } from "next/server";
import { withApi, optionsCors, ok } from "@/lib/http";
import { getBearer } from "@/lib/admin-auth";
import { tryOptionalUserId } from "@/lib/user-auth";
import { getPublicConfig } from "@/modules/admin-config/config.service";

export const OPTIONS = optionsCors();

// Public route used by the mobile app. Optional MOBILE Bearer token only
// personalizes friendsEnabled; invalid/absent tokens degrade to anonymous.
export const GET = withApi(async ({ req }: { req: NextRequest }) => {
  const token = getBearer(req);
  const userId = await tryOptionalUserId(token);
  return ok(await getPublicConfig(userId));
});
