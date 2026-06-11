import { vi } from "vitest";

// Mock Next.js server-only APIs
vi.mock("server-only", () => ({}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(() => ({
    get: vi.fn(() => undefined),
    set: vi.fn(),
    delete: vi.fn(),
    has: vi.fn(() => false),
  })),
}));

// Ensure JWT_SECRET is available in tests
process.env["JWT_SECRET"] = "test-secret-that-is-long-enough-for-testing-purposes";
process.env["NODE_ENV"] = "test";
