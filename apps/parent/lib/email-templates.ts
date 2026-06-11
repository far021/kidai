interface FlaggedAlertVars {
  childName: string;
  reason: string;
  content: string;
  dashboardUrl: string;
}

export function flaggedAlertHtml(v: FlaggedAlertVars): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:system-ui,sans-serif;color:#111827;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.1);">
        <tr><td style="background:#7c3aed;padding:24px 32px;">
          <h1 style="margin:0;color:#fff;font-size:20px;">⚠️ KidAI Flagged Message Alert</h1>
        </td></tr>
        <tr><td style="padding:32px;">
          <p style="margin:0 0 16px;font-size:16px;">
            A message from <strong>${escHtml(v.childName)}</strong> was flagged by the KidAI safety filter.
          </p>
          <table width="100%" cellpadding="12" style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;margin-bottom:24px;">
            <tr><td>
              <p style="margin:0 0 8px;font-size:13px;color:#991b1b;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Flag reason</p>
              <p style="margin:0;font-size:15px;color:#7f1d1d;">${escHtml(v.reason)}</p>
            </td></tr>
          </table>
          <p style="margin:0 0 8px;font-size:13px;color:#6b7280;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Message content</p>
          <blockquote style="margin:0 0 24px;padding:16px;background:#f3f4f6;border-left:4px solid #d1d5db;border-radius:0 8px 8px 0;font-size:15px;color:#374151;">
            ${escHtml(v.content)}
          </blockquote>
          <a href="${v.dashboardUrl}"
             style="display:inline-block;background:#7c3aed;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;font-size:15px;">
            View in Dashboard →
          </a>
        </td></tr>
        <tr><td style="padding:16px 32px;background:#f9fafb;border-top:1px solid #e5e7eb;">
          <p style="margin:0;font-size:13px;color:#9ca3af;">
            Sent by KidAI · <a href="${v.dashboardUrl}" style="color:#7c3aed;">Manage your account</a>
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

interface WeeklyDigestVars {
  totalMessages: number;
  flaggedCount: number;
  flaggedMessages: Array<{ content: string; flagReason: string | null; createdAt: Date }>;
  sampleMessages: Array<{ content: string; createdAt: Date }>;
}

export function weeklyDigestHtml(v: WeeklyDigestVars): string {
  const flaggedRows = v.flaggedMessages
    .map(
      (m) => `<tr>
      <td style="padding:10px 12px;font-size:14px;color:#374151;border-bottom:1px solid #e5e7eb;">${escHtml(m.content)}</td>
      <td style="padding:10px 12px;font-size:13px;color:#ef4444;border-bottom:1px solid #e5e7eb;">${escHtml(m.flagReason ?? "")}</td>
    </tr>`
    )
    .join("");

  const sampleItems = v.sampleMessages
    .map((m) => `<li style="margin-bottom:8px;font-size:15px;color:#374151;">"${escHtml(m.content)}"</li>`)
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:system-ui,sans-serif;color:#111827;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.1);">
        <tr><td style="background:#7c3aed;padding:24px 32px;">
          <h1 style="margin:0;color:#fff;font-size:20px;">📊 KidAI Weekly Digest</h1>
        </td></tr>
        <tr><td style="padding:32px;">
          <p style="margin:0 0 24px;font-size:16px;color:#6b7280;">Here's what happened on KidAI this week.</p>

          <table width="100%" cellpadding="16" style="background:#f5f3ff;border-radius:8px;margin-bottom:28px;">
            <tr>
              <td align="center" style="border-right:1px solid #ddd6fe;">
                <p style="margin:0;font-size:32px;font-weight:700;color:#7c3aed;">${v.totalMessages}</p>
                <p style="margin:4px 0 0;font-size:13px;color:#6b7280;">Total messages</p>
              </td>
              <td align="center">
                <p style="margin:0;font-size:32px;font-weight:700;color:${v.flaggedCount > 0 ? "#ef4444" : "#22c55e"};">${v.flaggedCount}</p>
                <p style="margin:4px 0 0;font-size:13px;color:#6b7280;">Flagged messages</p>
              </td>
            </tr>
          </table>

          ${
            v.flaggedMessages.length > 0
              ? `<h2 style="font-size:16px;color:#111827;margin:0 0 12px;">Flagged messages this week</h2>
            <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;margin-bottom:28px;">
              <tr style="background:#f9fafb;">
                <th style="padding:10px 12px;text-align:left;font-size:13px;color:#6b7280;">Message</th>
                <th style="padding:10px 12px;text-align:left;font-size:13px;color:#6b7280;">Reason</th>
              </tr>
              ${flaggedRows}
            </table>`
              : ""
          }

          ${
            v.sampleMessages.length > 0
              ? `<h2 style="font-size:16px;color:#111827;margin:0 0 12px;">Sample questions this week</h2>
            <ul style="margin:0 0 24px;padding-left:20px;">${sampleItems}</ul>`
              : ""
          }
        </td></tr>
        <tr><td style="padding:16px 32px;background:#f9fafb;border-top:1px solid #e5e7eb;">
          <p style="margin:0;font-size:13px;color:#9ca3af;">Sent weekly by KidAI</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function escHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
