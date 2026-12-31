import { body, publicRoute, rateLimit } from "@/lib/api";
import { resetCustomerPassword } from "@/modules/customers";
import { setPasswordInput } from "@/modules/schemas";

export const POST = publicRoute(async ({ req, tenant }) => {
  await rateLimit(req, "customer-reset", 10, 900);
  const { token, password } = await body(req, setPasswordInput);
  await resetCustomerPassword(tenant.id, token, password);
});
