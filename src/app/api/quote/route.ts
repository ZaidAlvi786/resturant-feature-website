import { body, publicRoute, rateLimit } from "@/lib/api";
import { currentCustomer } from "@/lib/customer-session";
import { quoteOrder } from "@/modules/orders";
import { quoteInput } from "@/modules/schemas";

export const POST = publicRoute(async ({ req, tenant }) => {
  await rateLimit(req, "quote", 120, 60);
  return quoteOrder(tenant.id, await body(req, quoteInput), (await currentCustomer(tenant.id))?.id);
});
