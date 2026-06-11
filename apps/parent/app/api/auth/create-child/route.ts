import "server-only";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@kidai/db";
import { hashPassword } from "@/lib/password";
import { verifyAuth } from "@/lib/auth";

const CreateChildSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  pin: z
    .string()
    .min(4, "PIN must be at least 4 digits")
    .max(8, "PIN must be at most 8 digits")
    .regex(/^\d+$/, "PIN must contain only numbers"),
  dailyMessageLimit: z.number().int().min(1).max(500).optional(),
});

export async function POST(req: NextRequest) {
  const session = await verifyAuth(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role !== "PARENT") {
    return NextResponse.json({ error: "Forbidden: parent access required" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = CreateChildSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { name, pin, dailyMessageLimit } = parsed.data;

  // Verify the parent's family still exists
  const family = await prisma.family.findUnique({ where: { id: session.familyId } });
  if (!family) {
    return NextResponse.json({ error: "Family not found" }, { status: 404 });
  }

  const passwordHash = await hashPassword(pin);

  const child = await prisma.user.create({
    data: {
      name,
      passwordHash,
      role: "CHILD",
      familyId: session.familyId,
      ...(dailyMessageLimit !== undefined ? { dailyMessageLimit } : {}),
    },
    select: { id: true, name: true, role: true, familyId: true, dailyMessageLimit: true },
  });

  return NextResponse.json(
    {
      childId: child.id,
      name: child.name,
      pin, // returned once so the parent can share it with the child
      familyId: child.familyId,
      dailyMessageLimit: child.dailyMessageLimit,
    },
    { status: 201 }
  );
}
