import "server-only";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@kidai/db";
import { verifyPassword } from "@/lib/password";
import { createToken, authCookie } from "@/lib/jwt";

const ChildLoginSchema = z.object({
  parentEmail: z.string().email("Enter your parent's email address"),
  childName: z.string().min(1, "Enter your name"),
  pin: z.string().min(1, "Enter your PIN"),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = ChildLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { parentEmail, childName, pin } = parsed.data;

  // Resolve family via parent email
  const parent = await prisma.user.findUnique({
    where: { email: parentEmail },
    select: { familyId: true, role: true },
  });

  // Find the child by name within the family
  const child = parent
    ? await prisma.user.findFirst({
        where: { name: childName, familyId: parent.familyId, role: "CHILD" },
      })
    : null;

  // Constant-time path: always attempt bcrypt compare
  const passwordHash = child?.passwordHash ?? "$2b$12$invalidhashpaddingtomatchlength0000000000000";
  const valid = await verifyPassword(pin, passwordHash);

  if (!parent || parent.role !== "PARENT" || !child || !valid) {
    return NextResponse.json(
      { error: "Incorrect details — check with your parent" },
      { status: 401 }
    );
  }

  const token = await createToken({
    userId: child.id,
    role: "CHILD",
    familyId: child.familyId,
  });

  const response = NextResponse.json({
    userId: child.id,
    name: child.name,
    role: child.role,
  });
  response.headers.set("Set-Cookie", authCookie(token));
  return response;
}
