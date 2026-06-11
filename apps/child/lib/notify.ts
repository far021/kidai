export interface MessageEvent {
  messageId: string;
  childId: string;
  childName: string;
  familyId: string;
  content: string;
  sender: "USER" | "AI";
  flagged: boolean;
  flagReason: string | null;
  createdAt: string;
}

export async function notifyParentApp(event: MessageEvent): Promise<void> {
  const parentUrl = process.env.NEXT_PUBLIC_PARENT_URL ?? "http://localhost:3000";
  const secret = process.env.INTERNAL_API_SECRET;

  if (!secret) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[notify] INTERNAL_API_SECRET not set — skipping notification");
    }
    return;
  }

  try {
    await fetch(`${parentUrl}/api/notifications/new-message`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-internal-secret": secret,
      },
      body: JSON.stringify(event),
    });
  } catch {
    // Fire-and-forget: log but don't fail the chat response
    console.warn("[notify] Failed to reach parent notification endpoint");
  }
}
