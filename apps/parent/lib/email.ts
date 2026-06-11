import "server-only";
import { Resend } from "resend";
import { flaggedAlertHtml, weeklyDigestHtml } from "./email-templates";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.EMAIL_FROM ?? "KidAI <noreply@kidai.app>";
const PARENT_URL = process.env.NEXT_PUBLIC_PARENT_URL ?? "http://localhost:3000";

export interface FlaggedAlertPayload {
  to: string;
  childName: string;
  reason: string;
  content: string;
}

export interface WeeklyDigestPayload {
  to: string;
  totalMessages: number;
  flaggedCount: number;
  flaggedMessages: Array<{ content: string; flagReason: string | null; createdAt: Date }>;
  sampleMessages: Array<{ content: string; createdAt: Date }>;
}

export async function sendFlaggedAlert(payload: FlaggedAlertPayload): Promise<void> {
  await resend.emails.send({
    from: FROM,
    to: payload.to,
    subject: `⚠️ KidAI: A message from ${payload.childName} was flagged`,
    html: flaggedAlertHtml({
      childName: payload.childName,
      reason: payload.reason,
      content: payload.content,
      dashboardUrl: `${PARENT_URL}/dashboard`,
    }),
  });
}

export async function sendWeeklyDigest(payload: WeeklyDigestPayload): Promise<void> {
  await resend.emails.send({
    from: FROM,
    to: payload.to,
    subject: "KidAI Weekly Digest 📊",
    html: weeklyDigestHtml(payload),
  });
}
