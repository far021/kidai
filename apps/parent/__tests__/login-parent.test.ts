import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "../app/api/auth/login/route";

vi.mock("@kidai/db", () => ({
  prisma: {
    user: { findUnique: vi.fn() },
  },
}));

vi.mock("../lib/password", () => ({
  verifyPassword: vi.fn(),
}));

import { prisma } from "@kidai/db";
import { verifyPassword } from "../lib/password";

const PARENT_USER = {
  id: "parent-1",
  name: "Alice",
  email: "alice@test.com",
  passwordHash: "$2b$12$hashedpassword",
  role: "PARENT" as const,
  familyId: "family-1",
};

function makeRequest(body: unknown) {
  return new NextRequest("http://localhost/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => vi.clearAllMocks());

describe("POST /api/auth/login (parent)", () => {
  it("returns 200 with Set-Cookie on valid credentials", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(PARENT_USER as never);
    vi.mocked(verifyPassword).mockResolvedValue(true);

    const res = await POST(makeRequest({ email: "alice@test.com", password: "securepass1" }));
    expect(res.status).toBe(200);
    expect(res.headers.get("Set-Cookie")).toContain("kidai_session=");
    const body = await res.json() as { role: string };
    expect(body.role).toBe("PARENT");
  });

  it("returns 401 for wrong password", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(PARENT_USER as never);
    vi.mocked(verifyPassword).mockResolvedValue(false);

    const res = await POST(makeRequest({ email: "alice@test.com", password: "wrongpass" }));
    expect(res.status).toBe(401);
    expect(res.headers.get("Set-Cookie")).toBeNull();
  });

  it("returns 401 for non-existent email (no enumeration leak)", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
    vi.mocked(verifyPassword).mockResolvedValue(false);

    const res = await POST(makeRequest({ email: "nobody@test.com", password: "anypass" }));
    expect(res.status).toBe(401);
    const body = await res.json() as { error: string };
    // Same generic message — doesn't reveal whether account exists
    expect(body.error).toBe("Invalid email or password");
  });

  it("returns 401 when a CHILD user tries to log in via parent endpoint", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      ...PARENT_USER,
      role: "CHILD",
    } as never);
    vi.mocked(verifyPassword).mockResolvedValue(true);

    const res = await POST(makeRequest({ email: "alice@test.com", password: "securepass1" }));
    expect(res.status).toBe(401);
  });

  it("returns 400 for missing fields", async () => {
    const res = await POST(makeRequest({ email: "alice@test.com" }));
    expect(res.status).toBe(400);
  });
});
