import { publicRoute, rateLimit } from "@/lib/api";
import { cancelByCustomer } from "@/modules/orders";

export const POST = publicRoute(async ({ req, tenant, params }) => {
  await rateLimit(req, "cancel", 10, 60);
