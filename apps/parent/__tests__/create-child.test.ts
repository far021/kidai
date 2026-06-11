import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "../app/api/auth/create-child/route";
import { createToken } from "../lib/jwt";

vi.mock("@kidai/db", () => ({
  prisma: {
    family: { findUnique: vi.fn() },
    user: { create: vi.fn() },
  },
}));

vi.mock("../lib/password", () => ({
  hashPassword: vi.fn().mockResolvedValue("$2b$12$hashedpin"),
}));

import { prisma } from "@kidai/db";

async function makeAuthRequest(body: unknown, role: "PARENT" | "CHILD" = "PARENT") {
  const token = await createToken({ userId: "user-1", role, familyId: "family-1" });
  return new NextRequest("http://localhost/api/auth/create-child", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: `kidai_session=${token}`,
    },
    body: JSON.stringify(body),
  });
}

function makeUnauthRequest(body: unknown) {
  return new NextRequest("http://localhost/api/auth/create-child", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => vi.clearAllMocks());

describe("POST /api/auth/create-child", () => {
  it("creates a child and returns credentials with 201", async () => {
    vi.mocked(prisma.family.findUnique).mockResolvedValue({ id: "family-1" } as never);
    vi.mocked(prisma.user.create).mockResolvedValue({
      id: "child-1",
      name: "Sam",
      role: "CHILD",
      familyId: "family-1",
      dailyMessageLimit: 50,
    } as never);

    const req = await makeAuthRequest({ name: "Sam", pin: "1234" });
    const res = await POST(req);
    expect(res.status).toBe(201);
    const body = await res.json() as { pin: string; name: string };
    expect(body.pin).toBe("1234");
    expect(body.name).toBe("Sam");
  });

  it("returns 401 with no auth cookie", async () => {
    const res = await POST(makeUnauthRequest({ name: "Sam", pin: "1234" }));
    expect(res.status).toBe(401);
  });

  it("returns 403 when authenticated as a CHILD (wrong role)", async () => {
    const req = await makeAuthRequest({ name: "Sam", pin: "1234" }, "CHILD");
    const res = await POST(req);
    expect(res.status).toBe(403);
  });

  it("returns 400 for a non-numeric PIN", async () => {
    const req = await makeAuthRequest({ name: "Sam", pin: "abcd" });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 for a PIN shorter than 4 digits", async () => {
    const req = await makeAuthRequest({ name: "Sam", pin: "12" });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 when name is missing", async () => {
    const req = await makeAuthRequest({ pin: "1234" });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 404 when the family no longer exists", async () => {
    vi.mocked(prisma.family.findUnique).mockResolvedValue(null);
    const req = await makeAuthRequest({ name: "Sam", pin: "1234" });
    const res = await POST(req);
    expect(res.status).toBe(404);
  });
});
