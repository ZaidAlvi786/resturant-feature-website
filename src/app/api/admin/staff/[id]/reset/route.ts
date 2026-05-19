import { z } from "zod";
import { managers, staffRoute } from "@/lib/api";
import { passwordLink } from "@/lib/links";
import { createResetLink } from "@/modules/staff";

export const POST = staffRoute(managers, async ({ req, tenant, staff, params }) => {
  const { token } = await createResetLink(tenant.id, staff, z.uuid().parse(params.id));
  return { link: passwordLink(req, token) };
});
