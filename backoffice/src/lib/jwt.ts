import { SignJWT, jwtVerify } from "jose";
import { env } from "./env";
import { parseDurationToSeconds } from "./crypto";

export type AdminAccessClaims = {
  sub: string;
  isOwner: boolean;
};

const ISSUER = "tarteel";
const AUDIENCE = "tarteel-backoffice";

function secret() {
  return new TextEncoder().encode(env().JWT_ADMIN_ACCESS_SECRET);
}

export async function signAdminAccessToken(claims: AdminAccessClaims): Promise<string> {
  const ttl = env().ADMIN_ACCESS_TOKEN_TTL;
  const expSeconds = parseDurationToSeconds(ttl);
  return new SignJWT({ isOwner: claims.isOwner })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(claims.sub)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + expSeconds)
    .sign(secret());
}

export async function verifyAdminAccessToken(token: string): Promise<AdminAccessClaims> {
  const { payload } = await jwtVerify(token, secret(), {
    issuer: ISSUER,
    audience: AUDIENCE,
    algorithms: ["HS256"],
  });
  const sub = payload.sub;
  if (!sub || typeof sub !== "string") throw new Error("Invalid token subject");
  return { sub, isOwner: payload.isOwner === true };
}
