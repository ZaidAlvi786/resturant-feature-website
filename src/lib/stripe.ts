/** The little of Stripe's API that hosted card payment needs. Without STRIPE_SECRET_KEY, online payment is simply not offered. */
import { createHmac, timingSafeEqual } from "node:crypto";
import { AppError } from "./errors";

export const onlinePayments = () => Boolean(process.env.STRIPE_SECRET_KEY);

export interface CheckoutSession {
  id: string; url: string | null; status: "open" | "complete" | "expired"; payment_status: string;
  amount_total: number; currency: string; metadata: Record<string, string>;
}

async function call(path: string, form?: Record<string, string>, idempotencyKey?: string): Promise<CheckoutSession> {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: form ? "POST" : "GET",
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, ...(idempotencyKey && { "Idempotency-Key": idempotencyKey }) },
    body: form && new URLSearchParams(form),
    signal: AbortSignal.timeout(15_000),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    console.error(JSON.stringify({ level: "error", at: new Date().toISOString(), stripe: res.status, message: data?.error?.message }));
    throw new AppError("payment_unavailable", "Card payment isn’t available right now. You can pay at the restaurant instead.", 502);
  }
  return data as CheckoutSession;
}

export const getSession = (id: string) => call(`checkout/sessions/${encodeURIComponent(id)}`);

/** Closes an unpaid payment page, so it can no longer be used to pay an out-of-date amount. */
export const expireSession = (id: string) => call(`checkout/sessions/${encodeURIComponent(id)}/expire`, {});

export function createSession(o: { amount: number; currency: string; description: string; returnUrl: string; metadata: Record<string, string>; idempotencyKey: string }) {
  return call("checkout/sessions", {
    mode: "payment",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": o.currency.toLowerCase(),
    "line_items[0][price_data][unit_amount]": String(o.amount),
    "line_items[0][price_data][product_data][name]": o.description,
    success_url: `${o.returnUrl}?paid=1`,
    cancel_url: o.returnUrl,
    ...Object.fromEntries(Object.entries(o.metadata).map(([k, v]) => [`metadata[${k}]`, v])),
  }, o.idempotencyKey);
}

/** Checks the Stripe-Signature header, so only Stripe can tell us that money arrived. */
export function verifyWebhook(payload: string, header: string | null, secret: string, now = Date.now()): boolean {
  const parts = (header ?? "").split(",").map((p) => p.split("=", 2));
  const time = Number(parts.find(([k]) => k === "t")?.[1]);
  if (!time || Math.abs(now / 1000 - time) > 300) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${time}.${payload}`).digest("hex"));
  return parts.some(([k, v]) => k === "v1" && v?.length === expected.length && timingSafeEqual(Buffer.from(v), expected));
}
