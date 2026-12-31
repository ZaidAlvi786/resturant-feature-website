import { publicRoute, rateLimit } from "@/lib/api";
import { eventStream } from "@/lib/sse";
import { realtimeFor } from "@/modules/events";
import { getTrackedOrder } from "@/modules/orders";

export const dynamic = "force-dynamic";
export const GET = publicRoute(async ({ req, tenant, params }) => {
  await rateLimit(req, "stream", 60, 60);
  const { id } = await getTrackedOrder(tenant.id, params.token);
  if (new URL(req.url).searchParams.has("config")) return { realtime: realtimeFor({ orderId: id }) };
  return eventStream(req, (e) => e.tenantId === tenant.id && e.orderId === id, async () => true);
});
