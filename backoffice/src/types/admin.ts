import type { AdminModule } from "@prisma/client";

export type AdminAuthContext = {
  adminUserId: string;
  isOwner: boolean;
};

export type AdminPermissionLevel = "view" | "edit";

export type PermissionMap = Record<AdminModule, { canView: boolean; canEdit: boolean }>;

export const ADMIN_MODULES: AdminModule[] = [
  "overview",
  "users",
  "content",
  "monetization",
  "analytics",
  "push_announcements",
  "team",
  "moderation",
];
