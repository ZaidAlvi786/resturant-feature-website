import { floor, staffRoute } from "@/lib/api";
import { getOverview } from "@/modules/business";
import { listOrders } from "@/modules/orders";

export const GET = staffRoute(floor, async ({ tenant }) => ({
  ...(await getOverview(tenant.id)),
