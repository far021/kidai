import { redirect } from "next/navigation";
import { prisma } from "@kidai/db";
import { getServerSession } from "@/lib/auth";
import { DashboardClient } from "./DashboardClient";

export default async function DashboardPage() {
  const session = await getServerSession();
  if (!session || session.role !== "PARENT") redirect("/login");

  const [parent, children] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
      select: { name: true },
    }),
    prisma.user.findMany({
      where: { familyId: session.familyId, role: "CHILD" },
      select: { id: true, name: true, dailyMessageLimit: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  if (!parent) redirect("/login");

  return (
    <DashboardClient
      familyId={session.familyId}
      parentName={parent.name}
      initialChildren={children}
    />
  );
}
