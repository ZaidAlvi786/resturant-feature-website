import { z } from "zod";
import { body, publicRoute, rateLimit } from "@/lib/api";
import { checkOnlinePayment, startOnlinePayment } from "@/modules/payments";

/** `start` returns the card payment page; `check` asks the provider whether it was paid. */
export const POST = publicRoute(async ({ req, tenant, params }) => {
  await rateLimit(req, "payment", 20, 60);
  const { action } = await body(req, z.object({ action: z.enum(["start", "check"]) }));
  if (action === "check") return checkOnlinePayment(tenant.id, params.token);
  // The host was already matched to this restaurant, so it is safe to send the guest back to it.
  const proto = req.headers.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "");
  return startOnlinePayment(tenant.id, params.token, `${proto}://${req.headers.get("host")}/order/${encodeURIComponent(params.token)}`);
});
