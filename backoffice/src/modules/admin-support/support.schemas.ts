import { z } from "zod";

export const listThreadsQuerySchema = z
  .object({
    q: z.string().optional(),
    status: z.enum(["all", "unread", "read"]).default("all"),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const replySchema = z
  .object({ message: z.string().min(1).max(2000) })
  .strict();
