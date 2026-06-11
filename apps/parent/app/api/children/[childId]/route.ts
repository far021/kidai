import "server-only";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@kidai/db";
import { verifyAuth } from "@/lib/auth";
import { hashPassword } from "@/lib/password";

const UpdateChildSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  dailyMessageLimit: z.number().int().min(1).max(500).optional(),
  newPin: z
    .string()
    .min(4)
    .max(8)
    .regex(/^\d+$/, "PIN must be digits only")
    .optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: { childId: string } }
) {
  const session = await verifyAuth(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "PARENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  // Verify the child belongs to this parent's family
  const child = await prisma.user.findUnique({
    where: { id: params.childId },
    select: { id: true, familyId: true, role: true },
  });
  if (!child || child.familyId !== session.familyId || child.role !== "CHILD") {
    return NextResponse.json({ error: "Child not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = UpdateChildSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { name, dailyMessageLimit, newPin } = parsed.data;

  const update: Record<string, unknown> = {};
  if (name !== undefined) update.name = name;
  if (dailyMessageLimit !== undefined) update.dailyMessageLimit = dailyMessageLimit;
  if (newPin !== undefined) update.passwordHash = await hashPassword(newPin);

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: params.childId },
    data: update,
    select: { id: true, name: true, dailyMessageLimit: true },
  });

  return NextResponse.json({ child: updated });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { childId: string } }
) {
  const session = await verifyAuth(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "PARENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const child = await prisma.user.findUnique({
    where: { id: params.childId },
    select: { familyId: true, role: true },
  });
  if (!child || child.familyId !== session.familyId || child.role !== "CHILD") {
    return NextResponse.json({ error: "Child not found" }, { status: 404 });
  }

  await prisma.user.delete({ where: { id: params.childId } });
  return NextResponse.json({ ok: true });
}
