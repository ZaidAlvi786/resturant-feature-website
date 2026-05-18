import { z } from "zod";
import { body, managers, staffRoute } from "@/lib/api";
import { createPromo, listPromos, setPromoActive } from "@/modules/business";
import { promoInput } from "@/modules/schemas";

export const GET = staffRoute(managers, ({ tenant }) => listPromos(tenant.id));
export const POST = staffRoute(managers, async ({ req, tenant, staff }) => createPromo(tenant.id, staff.userId, await body(req, promoInput)));
export const PATCH = staffRoute(managers, async ({ req, tenant, staff }) => {
  const { id, active } = await body(req, z.object({ id: z.uuid(), active: z.boolean() }));
  await setPromoActive(tenant.id, staff.userId, id, active);
});
