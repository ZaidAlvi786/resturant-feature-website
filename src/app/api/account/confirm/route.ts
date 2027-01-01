import { body, publicRoute, rateLimit } from "@/lib/api";
import { confirmEmail } from "@/modules/customers";
import { confirmInput } from "@/modules/schemas";

export const POST = publicRoute(async ({ req, tenant }) => {
  await rateLimit(req, "confirm", 10, 900);
  await confirmEmail(tenant.id, (await body(req, confirmInput)).token);
});
