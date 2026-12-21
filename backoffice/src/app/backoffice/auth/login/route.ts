import { NextRequest } from "next/server";
import { withApi, optionsCors, readJson, ok } from "@/lib/http";
import { loginSchema } from "@/modules/admin-auth/auth.schemas";
import { login } from "@/modules/admin-auth/auth.service";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export const OPTIONS = optionsCors();

export const POST = withApi(async ({ req }: { req: NextRequest }) => {
  const ip = clientIp(req);
  await rateLimit(`bo-login:${ip}`, 20, 60_000); // 20/min per IP
  const body = await readJson(req, loginSchema);
  const result = await login(body, ip);
  // Serialize dates to ISO (NextResponse.json does this, but be explicit for clarity).
  return ok({
    admin: result.admin,
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
    refreshExpiresAt: result.refreshExpiresAt.toISOString(),
  });
});
