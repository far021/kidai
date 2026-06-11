import { vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(() => ({
    get: vi.fn(() => undefined),
    set: vi.fn(),
    delete: vi.fn(),
    has: vi.fn(() => false),
  })),
}));

process.env["JWT_SECRET"] = "test-secret-that-is-long-enough-for-testing-purposes";
process.env["NODE_ENV"] = "test";
