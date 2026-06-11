import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { screenMessage, getCannedResponse } from "@/lib/safety";
import { mockSparkResponse } from "@/lib/anthropic";

const schema = z.object({ content: z.string().min(1).max(2000) });

async function* streamWords(text: string): AsyncGenerator<string> {
  const words = text.split(" ");
  for (let i = 0; i < words.length; i++) {
    yield (i === 0 ? "" : " ") + words[i];
    await new Promise((r) => setTimeout(r, 40 + Math.random() * 40));
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const { content } = parsed.data;
  const screen = screenMessage(content);
  const replyText = screen.blocked ? getCannedResponse(screen.category) : mockSparkResponse(content);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: string) => controller.enqueue(encoder.encode(`data: ${data}\n\n`));
      for await (const chunk of streamWords(replyText)) {
        send(JSON.stringify({ token: chunk }));
      }
      send(JSON.stringify({ done: true }));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "X-Accel-Buffering": "no",
    },
  });
}
