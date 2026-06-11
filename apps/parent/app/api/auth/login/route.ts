import "server-only";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@kidai/db";
import { verifyPassword } from "@/lib/password";
import { createToken, authCookie } from "@/lib/jwt";

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });
  // Constant-time path: always attempt a bcrypt compare even when user not found
  const passwordHash = user?.passwordHash ?? "$2b$12$invalidhashpaddingtomatchlength0000000000000";
  const valid = await verifyPassword(password, passwordHash);

  if (!user || user.role !== "PARENT" || !valid) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const token = await createToken({
    userId: user.id,
    role: "PARENT",
    familyId: user.familyId,
  });

  const response = NextResponse.json({
    userId: user.id,
    name: user.name,
    role: user.role,
    familyId: user.familyId,
  });
  response.headers.set("Set-Cookie", authCookie(token));
  return response;
}
