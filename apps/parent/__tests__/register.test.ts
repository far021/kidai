import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "../app/api/auth/register/route";

vi.mock("@kidai/db", () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    family: { create: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock("../lib/password", () => ({
  hashPassword: vi.fn().mockResolvedValue("$2b$12$hashedpassword"),
}));

import { prisma } from "@kidai/db";

function makeRequest(body: unknown) {
  return new NextRequest("http://localhost/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("POST /api/auth/register", () => {
  it("creates a family and parent user, returns 201 with a Set-Cookie header", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.$transaction).mockImplementation(async (fn) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return fn({ family: { create: vi.fn().mockResolvedValue({ id: "family-1" }) }, user: { create: vi.fn().mockResolvedValue({ id: "user-1", name: "Alice", email: "alice@test.com", role: "PARENT", familyId: "family-1" }) } } as any);
    });

    const res = await POST(makeRequest({ name: "Alice", email: "alice@test.com", password: "securepass1" }));
    expect(res.status).toBe(201);
    expect(res.headers.get("Set-Cookie")).toContain("kidai_session=");
    const body = await res.json() as { role: string };
    expect(body.role).toBe("PARENT");
  });

  it("returns 409 when email is already registered", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: "existing",
      email: "alice@test.com",
    } as never);

    const res = await POST(makeRequest({ name: "Alice", email: "alice@test.com", password: "securepass1" }));
    expect(res.status).toBe(409);
  });

  it("returns 400 for invalid email", async () => {
    const res = await POST(makeRequest({ name: "Alice", email: "not-an-email", password: "securepass1" }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when password is too short (< 8 chars)", async () => {
    const res = await POST(makeRequest({ name: "Alice", email: "alice@test.com", password: "short" }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when name is missing", async () => {
    const res = await POST(makeRequest({ email: "alice@test.com", password: "securepass1" }));
    expect(res.status).toBe(400);
  });

  it("returns 400 for a non-JSON body", async () => {
    const req = new NextRequest("http://localhost/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: "not json",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});
