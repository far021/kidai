import { redirect } from "next/navigation";
import type { Sender } from "@kidai/db";
import { prisma } from "@kidai/db";
import { getServerSession } from "@/lib/auth";
import { ChatInterface } from "./ChatInterface";

export default async function ChatPage() {
  const session = await getServerSession();
  if (!session || session.role !== "CHILD") {
    redirect("/login");
  }

  const [child, dbMessages] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
      select: { name: true },
    }),
    prisma.message.findMany({
      where: { childId: session.userId },
      orderBy: { createdAt: "asc" },
      take: 50,
    }),
  ]);

  if (!child) redirect("/login");

  const initialMessages = dbMessages.map((m) => ({
    id: m.id,
    content: m.content,
    sender: m.sender as Sender,
    flagged: m.flagged,
    flagReason: m.flagReason,
    createdAt: m.createdAt.toISOString(),
  }));

  return <ChatInterface childName={child.name} initialMessages={initialMessages} />;
}
