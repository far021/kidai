import "server-only";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@kidai/db";
import { hashPassword } from "@/lib/password";
import { createToken, authCookie } from "@/lib/jwt";

const RegisterSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password too long"),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = RegisterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists" },
      { status: 409 }
    );
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.$transaction(async (tx) => {
    const family = await tx.family.create({ data: {} });
    return tx.user.create({
      data: { name, email, passwordHash, role: "PARENT", familyId: family.id },
    });
  });

  const token = await createToken({
    userId: user.id,
    role: "PARENT",
    familyId: user.familyId,
  });

  const response = NextResponse.json(
    { userId: user.id, name: user.name, role: user.role, familyId: user.familyId },
    { status: 201 }
  );
  response.headers.set("Set-Cookie", authCookie(token));
  return response;
}
