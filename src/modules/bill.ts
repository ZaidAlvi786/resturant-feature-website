/** Who a dine-in bill belongs to: the guest's visit (from scanning the table) and, when signed in, their account. */
import { withTenant } from "@/db/client";
import { onlinePayments } from "@/lib/stripe";
import { readSettings } from "./settings";
import type { OrderStatus } from "./types";

export interface Diner { visit: string | null; customerId: string | null }

/** SQL for the orders on one guest's bill. The arguments are the placeholders or columns holding the two ids. */
export const onBill = (visit: string, customer: string) =>
  `type='dine_in' and status not in ('rejected','cancelled') and created_at > now() - interval '12 hours'
   and (visit_id = ${visit} or customer_id = ${customer})`;

export interface BillOrder { number: number; token: string; status: OrderStatus; total: number; paid: boolean; items: string }
export interface Bill { currency: string; online: boolean; orders: BillOrder[]; due: number; paid: number }

export function getBill(tenantId: string, diner: Diner): Promise<Bill> {
  return withTenant(tenantId, async (db) => {
    const { currency } = await readSettings(db);
    const orders = await db.query<BillOrder>(
      `select o.number, o.tracking_token as token, o.status, o.total, o.payment_status='paid' as paid,
         (select string_agg(i.quantity || '× ' || i.name, ', ' order by i.sort) from order_items i where i.order_id=o.id) as items
       from orders o where ${onBill("$1::text", "$2::uuid")} order by o.created_at`, [diner.visit, diner.customerId]);
    const sum = (paid: boolean) => orders.filter((o) => o.paid === paid).reduce((s, o) => s + o.total, 0);
    return { currency, online: onlinePayments(), orders, due: sum(false), paid: sum(true) };
  });
}
