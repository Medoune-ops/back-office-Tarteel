import { prisma } from "./db";

/** Increment daily request counter (UTC day). Fire-and-forget; never fails the request. */
export async function bumpRequestCount(now = new Date()) {
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  try {
    await prisma.requestCount.upsert({
      where: { day },
      create: { day, count: 1 },
      update: { count: { increment: 1 } },
    });
  } catch {
    // never fail the API because of analytics counting
  }
}
