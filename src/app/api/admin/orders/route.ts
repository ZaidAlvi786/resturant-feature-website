import { z } from "zod";
import { everyone, staffRoute } from "@/lib/api";
import { listOrders } from "@/modules/orders";
import { orderStatus, orderType } from "@/modules/schemas";

const filter = z.object({
  status: orderStatus.optional(), type: orderType.optional(),
  from: z.iso.date().optional(), to: z.iso.date().optional(), open: z.coerce.boolean().optional(),
});
export const GET = staffRoute(everyone, async ({ req, tenant, staff }) => {
  const f = filter.parse(Object.fromEntries([...new URL(req.url).searchParams].filter(([, v]) => v)));
  // Kitchen accounts only ever see the live queue, without customer contact details.
  if (staff.role === "kitchen") {
    const orders = await listOrders(tenant.id, { open: true });
    return orders.map((o) => ({ ...o, customerName: null, customerPhone: null, deliveryAddress: null }));
  }
  return listOrders(tenant.id, f);
});
