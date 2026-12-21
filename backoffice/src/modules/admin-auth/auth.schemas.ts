import { z } from "zod";
import { ADMIN_MODULES } from "@/types/admin";

export const loginSchema = z
  .object({
    email: z.string().email().transform((v) => v.toLowerCase()),
    password: z.string().min(1).max(128),
    deviceId: z.string().min(1).max(200),
  })
  .strict();

export const refreshSchema = z
  .object({
    refreshToken: z.string().min(1),
    deviceId: z.string().min(1).max(200),
  })
  .strict();

export const logoutSchema = z
  .object({
    refreshToken: z.string().min(1).optional(),
    deviceId: z.string().min(1).max(200).optional(),
    allDevices: z.boolean().optional(),
  })
  .strict()
  .optional();

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(8).max(128),
  })
  .strict();

const permissionItemSchema = z
  .object({
    module: z.enum(ADMIN_MODULES as unknown as [string, ...string[]]),
    canView: z.boolean(),
    canEdit: z.boolean(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.canEdit && !val.canView) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "canEdit requires canView", path: ["canEdit"] });
    }
  });

export const inviteSchema = z
  .object({
    email: z.string().email().transform((v) => v.toLowerCase()),
    password: z.string().min(8).max(128),
    displayName: z.string().min(1).max(80),
    permissions: z.array(permissionItemSchema).min(1),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    newPassword: z.string().min(8).max(128),
  })
  .strict();

export const updatePermissionsSchema = z
  .object({
    permissions: z.array(permissionItemSchema).min(1),
  })
  .strict();

export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
export type LogoutInput = z.infer<typeof logoutSchema>;
export type InviteInput = z.infer<typeof inviteSchema>;
