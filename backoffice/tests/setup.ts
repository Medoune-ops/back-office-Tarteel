import { vi } from "vitest";

process.env.DATABASE_URL = process.env.DATABASE_URL || "postgresql://user:pass@localhost:5432/testdb";
process.env.JWT_ADMIN_ACCESS_SECRET = process.env.JWT_ADMIN_ACCESS_SECRET || "test-admin-access-secret-1234567890abcd";
process.env.ADMIN_ACCESS_TOKEN_TTL = process.env.ADMIN_ACCESS_TOKEN_TTL || "15m";
process.env.ADMIN_REFRESH_TOKEN_TTL_DAYS = process.env.ADMIN_REFRESH_TOKEN_TTL_DAYS || "14";
process.env.BACKOFFICE_CORS_ORIGINS = process.env.BACKOFFICE_CORS_ORIGINS || "http://localhost:3000";
process.env.EXPO_PUSH_URL = process.env.EXPO_PUSH_URL || "https://exp.host/--/api/v2/push/send";

// Default mock for push to prevent accidental network calls; individual tests can override.
vi.mock("@/lib/push", async () => {
  const actual = await vi.importActual<typeof import("@/lib/push")>("@/lib/push");
  return {
    ...actual,
    sendPushToTokens: vi.fn(async () => ({ sent: 0, disabled: [], errors: [] })),
    sendToUser: vi.fn(async () => ({ sent: 0, disabled: [], errors: [] })),
  };
});
