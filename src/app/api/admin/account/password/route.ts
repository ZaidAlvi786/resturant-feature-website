import { body, everyone, rateLimit, staffRoute } from "@/lib/api";
import { changePasswordInput } from "@/modules/schemas";
import { changeOwnPassword } from "@/modules/staff";

export const POST = staffRoute(everyone, async ({ req, tenant, staff }) => {
  await rateLimit(req, `password:${staff.userId}`, 10, 900);
  const { current, password } = await body(req, changePasswordInput);
  await changeOwnPassword(tenant.id, staff.userId, current, password);
});
