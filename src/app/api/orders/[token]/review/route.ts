import { body, publicRoute, rateLimit } from "@/lib/api";
import { addReview } from "@/modules/extras";
import { reviewInput } from "@/modules/schemas";

export const POST = publicRoute(async ({ req, tenant, params }) => {
  await rateLimit(req, "review", 5, 300);
  await addReview(tenant.id, params.token, await body(req, reviewInput));
});
