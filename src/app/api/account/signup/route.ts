import { body, publicRoute, rateLimit } from "@/lib/api";
import { signedInResponse } from "@/lib/session-cookie";
import { signUp } from "@/modules/customers";
import { signUpInput } from "@/modules/schemas";

export const POST = publicRoute(async ({ req, tenant }) => {
  await rateLimit(req, "signup", 5, 900);
  return signedInResponse(await signUp(tenant.id, await body(req, signUpInput)));
});
