const RESEND_ENDPOINT = "https://api.resend.com/emails";

export type SendEmailResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

/** Resend is optional in development, but required before signup in production. */
export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.RESEND_FROM_EMAIL?.trim());
}

function fromAddress(): string {
  return process.env.RESEND_FROM_EMAIL?.trim() ?? "";
}

/**
 * Sends one transactional email through Resend's HTTP API. We intentionally
 * keep this to account confirmation: no marketing or notification mail.
 */
async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = fromAddress();
  if (!apiKey || !from) {
    return { ok: false, error: "RESEND_API_KEY or RESEND_FROM_EMAIL is not set" };
  }

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    const payload = (await response.json().catch(() => null)) as
      | { id?: unknown; message?: unknown }
      | null;

    if (!response.ok) {
      const detail =
        typeof payload?.message === "string" ? payload.message : `HTTP ${response.status}`;
      console.error("[email] Resend rejected the message:", detail);
      return { ok: false, error: detail };
    }

    return { ok: true, id: typeof payload?.id === "string" ? payload.id : "" };
  } catch (error) {
    console.error("[email] Could not reach Resend:", error);
    return { ok: false, error: "Could not reach the email provider" };
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendVerificationEmail(input: {
  to: string;
  name: string;
  verificationUrl: string;
}): Promise<SendEmailResult> {
  const plainName = (input.name || "there").replace(/[\r\n\t]+/g, " ").trim() || "there";
  const name = escapeHtml(plainName);
  const email = escapeHtml(input.to);
  const url = escapeHtml(input.verificationUrl);

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#0b0f14;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#e6edf3;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#0b0f14;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#121821;border:1px solid #22303f;border-radius:12px;padding:32px;">
            <tr>
              <td>
                <p style="margin:0 0 8px;font-size:13px;letter-spacing:0.08em;text-transform:uppercase;color:#6ee7b7;">ServAns</p>
                <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#f8fafc;">Confirm your email address</h1>
                <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#cbd5e1;">Hi ${name},</p>
                <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#cbd5e1;">
                  Thanks for creating a ServAns account. Confirm that <strong style="color:#f8fafc;">${email}</strong> belongs to you by clicking the button below.
                </p>
                <p style="margin:0 0 24px;">
                  <a href="${url}" style="display:inline-block;background:#10b981;color:#052e1b;font-weight:600;font-size:14px;padding:12px 22px;border-radius:8px;text-decoration:none;">Confirm email address</a>
                </p>
                <p style="margin:0 0 8px;font-size:12px;line-height:1.6;color:#94a3b8;">
                  This link expires in 24 hours. If the button does not work, copy this address into your browser:
                </p>
                <p style="margin:0 0 20px;font-size:12px;line-height:1.6;word-break:break-all;color:#6ee7b7;">${url}</p>
                <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
                  If you did not create a ServAns account, you can safely ignore this email. No account will be activated without confirmation.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = `Hi ${plainName},

Confirm your ServAns email address (${input.to}) by opening this link:

${input.verificationUrl}

The link expires in 24 hours. If you did not create an account, ignore this email.
`;

  return sendEmail({
    to: input.to,
    subject: "Confirm your ServAns email address",
    html,
    text,
  });
}
