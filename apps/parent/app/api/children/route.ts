import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@kidai/db";
import { verifyAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await verifyAuth(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "PARENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const children = await prisma.user.findMany({
    where: { familyId: session.familyId, role: "CHILD" },
    select: { id: true, name: true, dailyMessageLimit: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ children });
}
