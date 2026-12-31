import { body, publicRoute, rateLimit } from "@/lib/api";
import { currentCustomer } from "@/lib/customer-session";
import { AppError } from "@/lib/errors";
import { updateProfile } from "@/modules/customers";
import { profileInput } from "@/modules/schemas";

export const POST = publicRoute(async ({ req, tenant }) => {
  await rateLimit(req, "profile", 20, 60);
  const customer = await currentCustomer(tenant.id);
  if (!customer) throw new AppError("unauthorized", "Please sign in.", 401);
  await updateProfile(tenant.id, customer.id, await body(req, profileInput));
});
