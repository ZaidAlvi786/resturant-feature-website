import { verifyWebhook, type CheckoutSession } from "@/lib/stripe";
import { settleFromWebhook } from "@/modules/payments";

/** Stripe's webhook. Point it here for the `checkout.session.completed` and `checkout.session.async_payment_succeeded` events. */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const payload = await req.text();
  if (!secret || !verifyWebhook(payload, req.headers.get("stripe-signature"), secret)) return new Response("Bad signature", { status: 400 });
  const event = JSON.parse(payload) as { type: string; data: { object: CheckoutSession } };
  // A failure here returns 500, and Stripe then retries.
  if (event.type.startsWith("checkout.session.")) await settleFromWebhook(event.data.object);
  return Response.json({ received: true });
}
