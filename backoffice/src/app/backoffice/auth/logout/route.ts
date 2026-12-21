import { NextRequest } from "next/server";
import { withApi, optionsCors, readJson, noContent } from "@/lib/http";
import { logoutSchema } from "@/modules/admin-auth/auth.schemas";
import { logout } from "@/modules/admin-auth/auth.service";

export const OPTIONS = optionsCors();

// Open route in Fastify: identity comes only from the refresh token payload.
export const POST = withApi(async ({ req }: { req: NextRequest }) => {
  const body = (await readJson(req, logoutSchema)) ?? {};
  await logout({ refreshToken: body.refreshToken, deviceId: body.deviceId, allDevices: body.allDevices });
  return noContent();
});
