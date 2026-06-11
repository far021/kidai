import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "../app/api/auth/login/route";

vi.mock("@kidai/db", () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
  },
}));

vi.mock("../lib/password", () => ({
  verifyPassword: vi.fn(),
}));

import { prisma } from "@kidai/db";
import { verifyPassword } from "../lib/password";

const PARENT = { familyId: "family-1", role: "PARENT" as const };
const CHILD = {
  id: "child-1",
  name: "Sam",
  passwordHash: "$2b$12$hashedpin",
  role: "CHILD" as const,
  familyId: "family-1",
};

function makeRequest(body: unknown) {
  return new NextRequest("http://localhost:3001/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => vi.clearAllMocks());

describe("POST /api/auth/login (child)", () => {
  it("returns 200 with Set-Cookie on valid credentials", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(PARENT as never);
    vi.mocked(prisma.user.findFirst).mockResolvedValue(CHILD as never);
    vi.mocked(verifyPassword).mockResolvedValue(true);

    const res = await POST(
      makeRequest({ parentEmail: "parent@test.com", childName: "Sam", pin: "1234" })
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Set-Cookie")).toContain("kidai_session=");
    const body = await res.json() as { role: string };
    expect(body.role).toBe("CHILD");
  });

  it("returns 401 for wrong PIN", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(PARENT as never);
    vi.mocked(prisma.user.findFirst).mockResolvedValue(CHILD as never);
    vi.mocked(verifyPassword).mockResolvedValue(false);

    const res = await POST(
      makeRequest({ parentEmail: "parent@test.com", childName: "Sam", pin: "9999" })
    );
    expect(res.status).toBe(401);
  });

  it("returns 401 when parent email is not found", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
    vi.mocked(verifyPassword).mockResolvedValue(false);

    const res = await POST(
      makeRequest({ parentEmail: "nobody@test.com", childName: "Sam", pin: "1234" })
    );
    expect(res.status).toBe(401);
  });

  it("returns 401 when child name does not exist in family", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(PARENT as never);
    vi.mocked(prisma.user.findFirst).mockResolvedValue(null);
    vi.mocked(verifyPassword).mockResolvedValue(false);

    const res = await POST(
      makeRequest({ parentEmail: "parent@test.com", childName: "Ghost", pin: "1234" })
    );
    expect(res.status).toBe(401);
    const body = await res.json() as { error: string };
    // Generic message — no enumeration
    expect(body.error).toContain("check with your parent");
  });

  it("returns 400 for invalid parent email", async () => {
    const res = await POST(
      makeRequest({ parentEmail: "not-an-email", childName: "Sam", pin: "1234" })
    );
    expect(res.status).toBe(400);
  });

  it("returns 400 when fields are missing", async () => {
    const res = await POST(makeRequest({ childName: "Sam" }));
    expect(res.status).toBe(400);
  });
});
