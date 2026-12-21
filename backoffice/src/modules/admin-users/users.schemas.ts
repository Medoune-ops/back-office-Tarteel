import { z } from "zod";

export const listUsersQuerySchema = z
  .object({
    q: z.string().trim().max(200).optional(),
    status: z.enum(["all", "premium", "free", "banned"]).default("all"),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const banSchema = z
  .object({ reason: z.string().trim().min(1).max(300).optional() })
  .strict();

export const grantHeartsSchema = z
  .object({ amount: z.number().int().min(1).max(5) })
  .strict();

export const grantGemsSchema = z
  .object({ amount: z.number().int().min(1).max(1_000_000) })
  .strict();

export const grantPremiumSchema = z
  .object({ durationDays: z.union([z.number().int().min(1).max(3650), z.literal("lifetime")]) })
  .strict();

export const bulkGrantSchema = z
  .object({
    target: z.union([
      z.object({ segment: z.enum(["all", "premium", "free", "banned"]) }).strict(),
      z.object({ userIds: z.array(z.string().min(1)).min(1).max(5000) }).strict(),
    ]),
    gift: z.union([
      z.object({ kind: z.literal("hearts"), amount: z.number().int().min(1).max(5) }).strict(),
      z.object({ kind: z.literal("gems"), amount: z.number().int().min(1).max(1_000_000) }).strict(),
      z.object({ kind: z.literal("premium"), durationDays: z.union([z.number().int().min(1).max(3650), z.literal("lifetime")]) }).strict(),
    ]),
  })
  .strict();

export type ListUsersInput = z.infer<typeof listUsersQuerySchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type BanInput = z.infer<typeof banSchema>;
export type GrantHeartsInput = z.infer<typeof grantHeartsSchema>;
export type GrantGemsInput = z.infer<typeof grantGemsSchema>;
export type GrantPremiumInput = z.infer<typeof grantPremiumSchema>;
export type BulkGrantInput = z.infer<typeof bulkGrantSchema>;
