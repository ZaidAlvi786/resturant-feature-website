import { body, publicRoute, rateLimit } from "@/lib/api";
import { currentTable } from "@/lib/table-session";
import { createOrder } from "@/modules/orders";
import { orderInput } from "@/modules/schemas";

export const POST = publicRoute(async ({ req, tenant }) => {
  await rateLimit(req, "order", 10, 60);
  const input = await body(req, orderInput);
  const result = await createOrder(tenant.id, input, input.type === "dine_in" ? await currentTable(tenant.id) : null);
  return { number: result.number, trackingToken: result.trackingToken };
});
