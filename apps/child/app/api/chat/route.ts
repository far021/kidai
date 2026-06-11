import "server-only";
import { type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@kidai/db";
import { verifyAuth } from "@/lib/auth";
import { anthropic, CLAUDE_MODEL, SPARK_SYSTEM_PROMPT } from "@/lib/anthropic";
import { screenMessage, getCannedResponse } from "@/lib/safety";
import { notifyParentApp } from "@/lib/notify";

const ChatSchema = z.object({
  message: z
    .string()
    .min(1, "Message cannot be empty")
    .max(2000, "Message is too long"),
});

const encoder = new TextEncoder();

function sseData(payload: Record<string, unknown>): Uint8Array {
  return encoder.encode(`data: ${JSON.stringify(payload)}\n\n`);
}

function sseDone(): Uint8Array {
  return encoder.encode("data: [DONE]\n\n");
}

export async function POST(req: NextRequest) {
  // ── 1. Auth ──────────────────────────────────────────────────────────────
  const session = await verifyAuth(req);
  if (!session) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }
  if (session.role !== "CHILD") {
    return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403 });
  }

  // ── 2. Validate body ─────────────────────────────────────────────────────
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), { status: 400 });
  }

  const parsed = ChatSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ error: "Validation failed", details: parsed.error.flatten() }),
      { status: 400 }
    );
  }

  const { message } = parsed.data;

  // ── 3. Pre-screening ─────────────────────────────────────────────────────
  const screen = screenMessage(message);

  // ── 4. Save user message ─────────────────────────────────────────────────
  const [savedUserMsg, child] = await Promise.all([
    prisma.message.create({
      data: {
        childId: session.userId,
        familyId: session.familyId,
        content: message,
        sender: "USER",
        flagged: screen.flagged,
        flagReason: screen.reason || null,
      },
    }),
    prisma.user.findUnique({
      where: { id: session.userId },
      select: { name: true },
    }),
  ]);

  // ── 5. Notify parent app (socket emit + email if flagged) ────────────────
  await notifyParentApp({
    messageId: savedUserMsg.id,
    childId: session.userId,
    childName: child?.name ?? "Unknown",
    familyId: session.familyId,
    content: message,
    sender: "USER",
    flagged: screen.flagged,
    flagReason: screen.reason || null,
    createdAt: savedUserMsg.createdAt.toISOString(),
  });

  // ── 6. Build SSE stream ──────────────────────────────────────────────────
  const stream = new ReadableStream({
    async start(controller) {
      try {
        if (screen.blocked) {
          // Blocked by pre-screener — stream canned Spark response
          const canned = getCannedResponse(screen.category);

          // Stream character-by-character so the UI animates naturally
          for (const char of canned) {
            controller.enqueue(sseData({ token: char }));
          }

          await prisma.message.create({
            data: {
              childId: session.userId,
              familyId: session.familyId,
              content: canned,
              sender: "AI",
              flagged: false,
              flagReason: null,
            },
          });
        } else {
          // Pass to Claude — stream the response
          let fullResponse = "";

          const anthropicStream = await anthropic.messages.create({
            model: CLAUDE_MODEL,
            max_tokens: 1024,
            stream: true,
            system: SPARK_SYSTEM_PROMPT,
            messages: [{ role: "user", content: message }],
          });

          for await (const event of anthropicStream) {
            if (
              event.type === "content_block_delta" &&
              event.delta.type === "text_delta"
            ) {
              const token = event.delta.text;
              fullResponse += token;
              controller.enqueue(sseData({ token }));
            }
          }

          await prisma.message.create({
            data: {
              childId: session.userId,
              familyId: session.familyId,
              content: fullResponse,
              sender: "AI",
              flagged: false,
              flagReason: null,
            },
          });
        }

        controller.enqueue(sseDone());
        controller.close();
      } catch {
        // Surface a friendly error token rather than killing the stream abruptly
        controller.enqueue(
          sseData({ token: "Oops! Something went wrong. Please try again in a moment!" })
        );
        controller.enqueue(sseDone());
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no", // Disable nginx buffering in production
    },
  });
}
