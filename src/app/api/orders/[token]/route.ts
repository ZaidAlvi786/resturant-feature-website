import { publicRoute } from "@/lib/api";
import { getTrackedOrder } from "@/modules/orders";

export const GET = publicRoute(({ tenant, params }) => getTrackedOrder(tenant.id, params.token));
