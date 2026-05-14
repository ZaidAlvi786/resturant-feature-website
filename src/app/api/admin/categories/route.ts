import { z } from "zod";
import { body, managers, staffRoute } from "@/lib/api";
import { createCategory } from "@/modules/menu";

export const POST = staffRoute(managers, async ({ req, tenant, staff }) => {
  const { name } = await body(req, z.object({ name: z.string().trim().min(1).max(40) }));
  return createCategory(tenant.id, staff.userId, name);
});
