import "server-only";
import { type NextRequest, NextResponse } from "next/server";
import { prisma } from "@kidai/db";
import { sendWeeklyDigest } from "@/lib/email";

export async function POST(req: NextRequest) {
  // Vercel Cron sends Authorization: Bearer {CRON_SECRET}
  const auth = req.headers.get("Authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  let processed = 0;
  let skipped = 0;

  const families = await prisma.family.findMany({
    include: {
      users: { where: { role: "PARENT" }, select: { email: true } },
    },
  });

  for (const family of families) {
    const parentEmail = family.users[0]?.email;
    if (!parentEmail) {
      skipped++;
      continue;
    }

    const [totalMessages, flaggedMessages, sampleMessages] = await Promise.all([
      prisma.message.count({
        where: { familyId: family.id, createdAt: { gte: oneWeekAgo } },
      }),
      prisma.message.findMany({
        where: { familyId: family.id, flagged: true, createdAt: { gte: oneWeekAgo } },
        orderBy: { createdAt: "desc" },
        select: { content: true, flagReason: true, createdAt: true },
      }),
      prisma.message.findMany({
        where: {
          familyId: family.id,
          sender: "USER",
          flagged: false,
          createdAt: { gte: oneWeekAgo },
        },
        orderBy: { createdAt: "desc" },
        take: 3,
        select: { content: true, createdAt: true },
      }),
    ]);

    // Skip families with no activity this week
    if (totalMessages === 0) {
      skipped++;
      continue;
    }

    await sendWeeklyDigest({
      to: parentEmail,
      totalMessages,
      flaggedCount: flaggedMessages.length,
      flaggedMessages,
      sampleMessages,
    });

    await prisma.notificationLog.create({
      data: { familyId: family.id, type: "DIGEST" },
    });

    processed++;
  }

  return NextResponse.json({ processed, skipped });
}
