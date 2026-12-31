import { z } from "zod";
import { body, publicRoute, rateLimit } from "@/lib/api";
import { currentDiner } from "@/lib/diner";
import { getBill } from "@/modules/bill";
import { checkBillPayment, startBillPayment } from "@/modules/payments";

export const GET = publicRoute(async ({ tenant }) => getBill(tenant.id, await currentDiner(tenant.id)));

/** `start` returns the card payment page for the whole bill; `check` asks the provider whether it was paid. */
export const POST = publicRoute(async ({ req, tenant }) => {
  await rateLimit(req, "payment", 20, 60);
  const { action } = await body(req, z.object({ action: z.enum(["start", "check"]) }));
  const diner = await currentDiner(tenant.id);
  if (action === "check") return checkBillPayment(tenant.id, diner);
  const proto = req.headers.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "");
  return startBillPayment(tenant.id, diner, `${proto}://${req.headers.get("host")}/bill`);
});
