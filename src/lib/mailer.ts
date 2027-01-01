/** Email integration boundary. Uses Brevo when BREVO_API_KEY and MAIL_FROM (a sender verified in Brevo) are set.
 *  Otherwise MAIL_WEBHOOK_URL may name a service that accepts { to, subject, text, html, fromName } as JSON
 *  (with MAIL_WEBHOOK_TOKEN sent as a bearer token). */
import { after } from "next/server";

const brevoReady = () => !!process.env.BREVO_API_KEY && !!process.env.MAIL_FROM;
export const mailConfigured = () => brevoReady() || !!process.env.MAIL_WEBHOOK_URL || process.env.NODE_ENV !== "production";

async function post(url: string, headers: Record<string, string>, payload: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10_000),
  });
  // The service's explanation (unverified sender, bad key, blocked address) is what makes a failure fixable.
  if (!res.ok) throw new Error(`Mail service responded ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`);
}

/** Sends once the reply has gone, so response times give nothing away. `after` keeps a serverless function alive until
 *  the message has left; outside a request (tests, scripts) there is no function to keep alive. */
export function deliverLater(message: Parameters<typeof sendMail>[0]) {
  const send = () => sendMail(message).catch((error) => console.error(JSON.stringify({ level: "error", event: "mail_failed", error: String(error) })));
  try { after(send); } catch { void send(); }
}

export async function sendMail(message: { to: string; subject: string; text: string; html?: string; fromName?: string }) {
  if (brevoReady())
    return post("https://api.brevo.com/v3/smtp/email", { "api-key": process.env.BREVO_API_KEY!, Accept: "application/json" }, {
      sender: { email: process.env.MAIL_FROM, name: message.fromName || process.env.MAIL_FROM_NAME || "Staff accounts" },
      to: [{ email: message.to }],
      subject: message.subject,
      textContent: message.text,
      htmlContent: message.html,
    });
  const url = process.env.MAIL_WEBHOOK_URL;
  if (url) {
    const token = process.env.MAIL_WEBHOOK_TOKEN;
    return post(url, token ? { Authorization: `Bearer ${token}` } : {}, message);
  }
  // Development only: show the message in the server console. Never log reset links in production.
  if (process.env.NODE_ENV !== "production") console.log(`[mail] To: ${message.to}\n${message.subject}\n${message.text}`);
}
