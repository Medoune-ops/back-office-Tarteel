import { sendPushToTokens } from "@/lib/push";
import { adminNotificationsRepository } from "./notifications.repository";

export type BroadcastInput = {
  type: "feature" | "maintenance" | "incident" | "info";
  title: string;
  message: string;
  audience: "all" | "premium" | "free";
};

export async function broadcast(input: BroadcastInput, adminUserId: string) {
  const tokens = await adminNotificationsRepository.activeTokensForAudience(input.audience);
  const result = await sendPushToTokens(tokens.map((t) => t.token), {
    title: input.title,
    body: input.message,
    data: { kind: "announcement", type: input.type },
  });
  const summary = {
    ...input,
    targeted: tokens.length,
    sent: result.sent,
    disabled: result.disabled.length,
  };
  await adminNotificationsRepository.logBroadcast(adminUserId, summary);
  return summary;
}

export async function history(limit: number) {
  const logs = await adminNotificationsRepository.listBroadcasts(limit);
  return logs.map((l) => {
    const m = (l.metadata ?? {}) as Record<string, any>;
    return {
      id: l.id,
      sentAt: l.createdAt.toISOString(),
      sentBy: l.adminUser.displayName,
      type: m.type,
      title: m.title,
      message: m.message,
      audience: m.audience,
      targeted: m.targeted ?? 0,
      sent: m.sent ?? 0,
      disabled: m.disabled ?? 0,
    };
  });
}
