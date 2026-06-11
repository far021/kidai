import "server-only";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { verifyToken, AUTH_COOKIE } from "./jwt";

export type { SessionPayload } from "./jwt";

export async function getServerSession() {
  const store = cookies();
  const token = store.get(AUTH_COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function verifyAuth(req: NextRequest) {
  const token = req.cookies.get(AUTH_COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token);
}
