import "server-only";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@kidai/db";
import { verifyAuth } from "@/lib/auth";

const PAGE_SIZE = 30;

const QuerySchema = z.object({
  childId: z.string().min(1),
  page: z.coerce.number().int().min(1).default(1),
  flaggedOnly: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});

export async function GET(req: NextRequest) {
  const session = await verifyAuth(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "PARENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const queryObj = Object.fromEntries(req.nextUrl.searchParams.entries());
  const parsed = QuerySchema.safeParse(queryObj);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { childId, page, flaggedOnly, from, to } = parsed.data;

  // Security: confirm the child belongs to this parent's family
  const child = await prisma.user.findUnique({
    where: { id: childId },
    select: { familyId: true, role: true, name: true },
  });
  if (!child || child.familyId !== session.familyId || child.role !== "CHILD") {
    return NextResponse.json({ error: "Child not found" }, { status: 404 });
  }

  const where = {
    childId,
    ...(flaggedOnly ? { flagged: true } : {}),
    ...(from || to
      ? {
          createdAt: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(to) } : {}),
          },
        }
      : {}),
  };

  const [total, messages] = await Promise.all([
    prisma.message.count({ where }),
    prisma.message.findMany({
      where,
      orderBy: { createdAt: "asc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        childId: true,
        content: true,
        sender: true,
        flagged: true,
        flagReason: true,
        createdAt: true,
      },
    }),
  ]);

  return NextResponse.json({
    messages: messages.map((m) => ({
      ...m,
      createdAt: m.createdAt.toISOString(),
    })),
    total,
    page,
    pageSize: PAGE_SIZE,
    hasMore: page * PAGE_SIZE < total,
    childName: child.name,
  });
}
