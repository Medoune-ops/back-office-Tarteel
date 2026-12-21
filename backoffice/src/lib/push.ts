import { prisma } from "./db";
import { env } from "./env";

type PushPayload = {
  title: string;
  body: string;
  sound?: string;
  channelId?: string;
  data?: Record<string, unknown>;
};

/** Exact port of Fastify expoPush.ts semantics. */
export async function sendPushToTokens(tokens: string[], payload: PushPayload) {
  if (tokens.length === 0) return { sent: 0, disabled: [] as string[], errors: [] as string[] };
  const results: { ok: boolean; disabled: boolean; message?: string }[] = [];
  for (let i = 0; i < tokens.length; i += 100) {
    const chunk = tokens.slice(i, i + 100);
    try {
      const res = await fetch(env().EXPO_PUSH_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          chunk.map((to) => ({
            to,
            sound: payload.sound ?? "tarteel_notification.wav",
            channelId: payload.channelId ?? "tarteel-general-v1",
            title: payload.title,
            body: payload.body,
            ...(payload.data ? { data: payload.data } : {}),
          })),
        ),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) {
        results.push(...chunk.map(() => ({ ok: false, disabled: false, message: `Expo HTTP ${res.status}` })));
        continue;
      }
      const json = (await res.json()) as { data?: { status?: string; message?: string }[] };
      const tickets = json.data ?? [];
      chunk.forEach((_, idx) => {
        const t = tickets[idx];
        const message = t?.message;
        const unrecoverable =
          message === "DeviceNotRegistered" || message === "InvalidCredentials";
        results.push({ ok: t?.status === "ok", disabled: unrecoverable, message });
      });
    } catch (e) {
      results.push(...chunk.map(() => ({ ok: false, disabled: false, message: e instanceof Error ? e.message : String(e) })));
    }
  }
  const disabled: string[] = [];
  await Promise.all(
    tokens.map(async (token, idx) => {
      if (results[idx]?.disabled) {
        disabled.push(token);
        await prisma.deviceToken.updateMany({ where: { token }, data: { disabledAt: new Date() } });
      }
    }),
  );
  return {
    sent: results.filter((r) => r.ok).length,
    disabled,
    errors: results.flatMap((r) => (r.message ? [r.message] : [])),
  };
}

export async function sendToUser(userId: string, payload: PushPayload) {
  const tokens = await prisma.deviceToken.findMany({
    where: { userId, disabledAt: null },
    select: { token: true },
  });
  return sendPushToTokens(tokens.map((t) => t.token), payload);
}

/** Localized grant body — exact copy/pluralization from Fastify adminUsers.service.ts. */
export function grantBody(kind: "hearts" | "gems" | "premium", amount: number, lang: string, indefinite = false): string {
  const en = lang?.toLowerCase().startsWith("en");
  if (kind === "hearts") {
    return en
      ? `You received ${amount} ${amount === 1 ? "heart" : "hearts"}!`
      : `Tu as reçu ${amount} ${amount === 1 ? "cœur" : "cœurs"} !`;
  }
  if (kind === "gems") {
    return en
      ? `You received ${amount} ${amount === 1 ? "gem" : "gems"}!`
      : `Tu as reçu ${amount} ${amount === 1 ? "gemme" : "gemmes"} !`;
  }
  if (indefinite || amount === 0) {
    return en
      ? "You received Tarteel Plus for an indefinite period!"
      : "Tu as reçu Tarteel Plus pour une durée indéterminée !";
  }
  return en
    ? `You received Tarteel Plus for ${amount} ${amount === 1 ? "day" : "days"}!`
    : `Tu as reçu Tarteel Plus pour ${amount} ${amount === 1 ? "jour" : "jours"} !`;
}
