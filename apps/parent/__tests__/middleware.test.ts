import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "../middleware";
import { createToken } from "../lib/jwt";

function makeRequest(pathname: string, cookie?: string) {
  const url = `http://localhost${pathname}`;
  return new NextRequest(url, {
    headers: cookie ? { Cookie: cookie } : {},
  });
}

describe("parent app middleware", () => {
  it("allows unauthenticated access to /login", async () => {
    const res = await middleware(makeRequest("/login"));
    expect(res.status).not.toBe(302);
  });

  it("allows unauthenticated access to /api/auth/register", async () => {
    const res = await middleware(makeRequest("/api/auth/register"));
    expect(res.status).not.toBe(302);
  });

  it("redirects unauthenticated request to /dashboard → /login", async () => {
    const res = await middleware(makeRequest("/dashboard"));
    expect(res.status).toBe(307);
    expect(res.headers.get("Location")).toContain("/login");
  });

  it("allows authenticated PARENT to access /dashboard", async () => {
    const token = await createToken({ userId: "u1", role: "PARENT", familyId: "f1" });
    const res = await middleware(makeRequest("/dashboard", `kidai_session=${token}`));
    expect(res.status).toBe(200);
  });

  it("redirects CHILD token on /dashboard → /login (role mismatch)", async () => {
    const token = await createToken({ userId: "u1", role: "CHILD", familyId: "f1" });
    const res = await middleware(makeRequest("/dashboard", `kidai_session=${token}`));
    expect(res.status).toBe(307);
    expect(res.headers.get("Location")).toContain("/login");
  });

  it("redirects invalid/expired token on /dashboard → /login", async () => {
    const res = await middleware(makeRequest("/dashboard", "kidai_session=invalid.token.here"));
    expect(res.status).toBe(307);
  });
});
