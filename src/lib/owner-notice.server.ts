import { notifyOwner } from "@lovable.dev/email-js";

export type OwnerNotice = { subject: string; text: string; replyTo: string };

// On Lovable the notice goes to the project owner through Lovable's email service. On other
// hosting there is no LOVABLE_API_KEY, so it is sent with the store's own Resend account.
export async function sendOwnerNotice(notice: OwnerNotice, idempotencyKey: string): Promise<void> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const resendKey = process.env["RESEND_API_KEY"];
  const to = process.env["ORDER_NOTIFY_TO"];
  const from = process.env["ORDER_NOTIFY_FROM"];
  if (!lovableKey && resendKey && to && from) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${resendKey}`,
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({ from, to: [to], subject: notice.subject, text: notice.text, reply_to: notice.replyTo }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`Resend [${response.status}]: ${(await response.text()).slice(0, 300)}`);
    return;
  }
  await notifyOwner(notice, { apiKey: lovableKey, idempotencyKey });
}
