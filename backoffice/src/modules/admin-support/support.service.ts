import { err } from "@/lib/errors";
import { sendToUser } from "@/lib/push";
import type { z } from "zod";
import type { listThreadsQuerySchema } from "./support.schemas";
import { adminSupportRepository } from "./support.repository";

type ListQuery = z.infer<typeof listThreadsQuerySchema>;

export async function listThreads(query: ListQuery) {
  const grouped = await adminSupportRepository.groupThreads();
  const unreadCounts = await adminSupportRepository.unreadCounts();
  const unreadMap = new Map(unreadCounts.map((u) => [u.userId, u._count._all]));

  let rows = grouped.map((g) => ({
    userId: g.userId,
    lastMessageAt: g._max.createdAt ?? new Date(0),
    unread: unreadMap.get(g.userId) ?? 0,
  }));

  if (query.status === "unread") rows = rows.filter((r) => r.unread > 0);
  else if (query.status === "read") rows = rows.filter((r) => r.unread === 0);
  rows.sort((a, b) => b.lastMessageAt.getTime() - a.lastMessageAt.getTime());

  const userIds = rows.map((r) => r.userId);
  const users = await adminSupportRepository.usersByIds(userIds, query.q);
  const userMap = new Map(users.map((u) => [u.id, u]));

  const lastMessages = await adminSupportRepository.lastMessages(userIds);
  const lastMsgMap = new Map<string, { message: string; fromAdmin: boolean }>();
  for (const m of lastMessages) {
    if (!lastMsgMap.has(m.userId)) lastMsgMap.set(m.userId, { message: m.message, fromAdmin: m.fromAdmin });
  }

  const filtered = rows.filter((r) => userMap.has(r.userId));
  const total = filtered.length;
  const pageRows = filtered.slice((query.page - 1) * query.pageSize, query.page * query.pageSize);

  return {
    threads: pageRows.map((r) => {
      const u = userMap.get(r.userId)!;
      const lm = lastMsgMap.get(r.userId);
      return {
        userId: u.id,
        email: u.email,
        displayName: u.displayName,
        avatarInitials: u.avatarInitials,
        lastMessage: lm?.message ?? "",
        lastMessageFromAdmin: lm?.fromAdmin ?? false,
        lastMessageAt: r.lastMessageAt.toISOString(),
        unread: r.unread,
      };
    }),
    pagination: { page: query.page, pageSize: query.pageSize, total, totalPages: Math.ceil(total / query.pageSize) },
  };
}

export async function supportSummary() {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [unread, distinct, last24h] = await adminSupportRepository.summaryCounts(since);
  return { unread, total: distinct.length, last24h };
}

export async function getThread(userId: string) {
  const user = await adminSupportRepository.findUser(userId);
  if (!user) throw err(404, "NOT_FOUND", "User not found");
  const messages = await adminSupportRepository.getThreadMessages(userId);
  if (!messages.length) throw err(404, "NOT_FOUND", "No support thread for this user");
  return {
    messages: messages.map((m) => ({
      id: m.id,
      message: m.message,
      fromAdmin: m.fromAdmin,
      createdAt: m.createdAt.toISOString(),
    })),
  };
}

export async function reply(userId: string, message: string) {
  const user = await adminSupportRepository.findUser(userId);
  if (!user) throw err(404, "NOT_FOUND", "User not found");
  const created = await adminSupportRepository.createReply(userId, message);
  try {
    const body = message.length > 100 ? `${message.slice(0, 100)}…` : message;
    await sendToUser(userId, { title: "Réponse du support Tarteel", body, data: { kind: "support_reply" } });
  } catch {
    // best effort
  }
  return { id: created.id, createdAt: created.createdAt.toISOString() };
}
