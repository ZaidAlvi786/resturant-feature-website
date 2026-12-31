import { accountLimit, body, clearAccountLimit, publicRoute, rateLimit } from "@/lib/api";
import { signedInResponse } from "@/lib/session-cookie";
import { signInCustomer } from "@/modules/customers";
import { loginInput } from "@/modules/schemas";

export const POST = publicRoute(async ({ req, tenant }) => {
  await rateLimit(req, `customer-login:${tenant.id}`, 10, 300);
  const { email, password } = await body(req, loginInput);
  await accountLimit(`customer-login:${tenant.id}`, email, 10, 900);
  const token = await signInCustomer(tenant.id, email, password);
  await clearAccountLimit(`customer-login:${tenant.id}`, email);
  return signedInResponse(token);
});
