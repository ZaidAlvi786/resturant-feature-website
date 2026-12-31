import { publicRoute, rateLimit } from "@/lib/api";
import { reorderLines } from "@/modules/extras";

export const GET = publicRoute(async ({ req, tenant, params }) => {
  await rateLimit(req, "reorder", 30, 60);
  return reorderLines(tenant.id, params.token);
});
