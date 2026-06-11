import { vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: vi.fn(() => ({ get: vi.fn(() => undefined) })),
}));
process.env["JWT_SECRET"] = "test-secret-that-is-long-enough-for-vitest-runs-ok";
