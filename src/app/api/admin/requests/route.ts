import { z } from "zod";
import { body, floor, staffRoute } from "@/lib/api";
import { openRequests, resolveRequest } from "@/modules/extras";
import { recordBillPayment } from "@/modules/payments";

export const GET = staffRoute(floor, ({ tenant }) => openRequests(tenant.id));
/** `paid` records that the whole bill was taken in person. */
export const PATCH = staffRoute(floor, async ({ req, tenant, staff }) => {
  const { id, paid } = await body(req, z.object({ id: z.uuid(), paid: z.enum(["cash", "card"]).optional() }));
  return paid ? recordBillPayment(tenant.id, staff.userId, id, paid) : resolveRequest(tenant.id, staff.userId, id);
});
