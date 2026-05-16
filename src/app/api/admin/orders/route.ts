import { z } from "zod";
import { everyone, staffRoute } from "@/lib/api";
import { listOrders } from "@/modules/orders";
import { orderStatus, orderType } from "@/modules/schemas";

const filter = z.object({
  status: orderStatus.optional(), type: orderType.optional(),
  from: z.iso.date().optional(), to: z.iso.date().optional(), open: z.coerce.boolean().optional(),
});
export const GET = staffRoute(everyone, async ({ req, tenant, staff }) => {
