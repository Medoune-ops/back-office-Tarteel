import { NextRequest } from "next/server";
import { withApi, optionsCors, readJson, ok } from "@/lib/http";
import { refreshSchema } from "@/modules/admin-auth/auth.schemas";
import { refresh } from "@/modules/admin-auth/auth.service";
import { ADMIN_RATE_LIMITS, clientIp, rateLimit } from "@/lib/rate-limit";

export const OPTIONS = optionsCors();

export const POST = withApi(async ({ req }: { req: NextRequest }) => {
  const ip = clientIp(req);
  const rl = ADMIN_RATE_LIMITS.refresh;
  await rateLimit(`${rl.scope}:${ip}`, rl.limit, rl.windowMs); // 60/min per IP
  const body = await readJson(req, refreshSchema);
  const result = await refresh(body);
  return ok({
    admin: result.admin,
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
    refreshExpiresAt: result.refreshExpiresAt.toISOString(),
  });
});
