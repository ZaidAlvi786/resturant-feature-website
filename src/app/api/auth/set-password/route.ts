import { body, publicRoute, rateLimit } from "@/lib/api";
import { setPasswordInput } from "@/modules/schemas";
import { setPasswordWithToken } from "@/modules/staff";

export const POST = publicRoute(async ({ req, tenant }) => {
  await rateLimit(req, "set-password", 10, 900);
  const { token, password } = await body(req, setPasswordInput);
  await setPasswordWithToken(tenant.id, token, password);
});
