import { publicRoute, rateLimit } from "@/lib/api";
import { eventStream } from "@/lib/sse";
import { getTrackedOrder } from "@/modules/orders";

export const dynamic = "force-dynamic";
export const GET = publicRoute(async ({ req, tenant, params }) => {
  await rateLimit(req, "stream", 60, 60);
  const { id } = await getTrackedOrder(tenant.id, params.token);
  return eventStream(req, (e) => e.tenantId === tenant.id && e.orderId === id, async () => true);
});
