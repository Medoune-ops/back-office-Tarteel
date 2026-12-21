import { jwtVerify } from "jose";
import { TextEncoder } from "node:util";
import { env } from "./env";

/**
 * Equivalent of Fastify core/optionalAuth.ts: verify a MOBILE access token.
 * Returns the user id only when the signature is valid and the account is
 * verified (`ev !== false`). Never throws — public routes degrade to anon.
 */
export async function tryOptionalUserId(token: string | null): Promise<string | null> {
  if (!token) return null;
  try {
    const secret = env().JWT_ACCESS_SECRET;
    if (!secret) return null;
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
      issuer: "tarteel",
      audience: "tarteel-app",
      algorithms: ["HS256"],
    });
    if (payload.ev === false) return null;
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}
