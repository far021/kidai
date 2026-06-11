import { SignJWT, jwtVerify, type JWTPayload } from "jose";

export const AUTH_COOKIE = "kidai_session";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  userId: string;
  role: "PARENT" | "CHILD";
  familyId: string;
}

function secret(): Uint8Array {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET environment variable is not configured");
  return new TextEncoder().encode(s);
}

export async function createToken(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
}

export async function verifyToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret());
    const p = payload as JWTPayload & Partial<SessionPayload>;
    if (!p.userId || !p.role || !p.familyId) return null;
    return { userId: p.userId, role: p.role, familyId: p.familyId };
  } catch {
    return null;
  }
}

export function authCookie(token: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${AUTH_COOKIE}=${token}; HttpOnly${secure}; SameSite=Strict; Path=/; Max-Age=${COOKIE_MAX_AGE}`;
}

export function clearAuthCookie(): string {
  return `${AUTH_COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
}
