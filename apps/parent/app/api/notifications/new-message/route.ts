import "server-only";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@kidai/db";
import { emitToFamily } from "@/lib/socket";
import { sendFlaggedAlert } from "@/lib/email";

const MessageEventSchema = z.object({
  messageId: z.string(),
  childId: z.string(),
  childName: z.string(),
  familyId: z.string(),
  content: z.string(),
  sender: z.enum(["USER", "AI"]),
  flagged: z.boolean(),
  flagReason: z.string().nullable(),
  createdAt: z.string(),
});

export async function POST(req: NextRequest) {
  // Internal-only route — verified by shared secret, not JWT
  const secret = req.headers.get("x-internal-secret");
  if (!secret || secret !== process.env.INTERNAL_API_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = MessageEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const msg = parsed.data;

  // 1. Emit to parent's socket room so the dashboard updates live
  emitToFamily(msg.familyId, "new-message", msg);

  // 2. If flagged, send email alert to the parent
  if (msg.flagged) {
    const parent = await prisma.user.findFirst({
      where: { familyId: msg.familyId, role: "PARENT" },
      select: { email: true },
    });

    if (parent?.email) {
      await sendFlaggedAlert({
        to: parent.email,
        childName: msg.childName,
        reason: msg.flagReason ?? "Safety filter triggered",
        content: msg.content,
      });

      await prisma.notificationLog.create({
        data: {
          familyId: msg.familyId,
          messageId: msg.messageId,
          type: "FLAG",
        },
      });
    }
  }

  return NextResponse.json({ ok: true });
}
