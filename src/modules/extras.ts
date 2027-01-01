/** Calling staff to a table, reviews after an order, and ordering the same again. */
import { withTenant } from "@/db/client";
import { AppError, notFound } from "@/lib/errors";
import { onBill, type Diner } from "./bill";
import { publish } from "./events";
import { readMenu } from "./menu";
import { unitPrice } from "./pricing";
import { audit } from "./settings";
import type { OrderType } from "./types";

export interface TableRequest {
  id: string; tableNumber: number; kind: "waiter" | "bill"; note: string | null; createdAt: string;
  /** For a bill: what is still owed, across how many orders. */
  due: number; orders: number; currency: string;
}

/** One open request per guest and kind: tapping again only refreshes the note. */
export function requestService(
  tenantId: string, table: { tableId: string; number: number }, kind: "waiter" | "bill", note?: string, diner: Diner = { visit: null, customerId: null },
) {
  return withTenant(tenantId, async (db) => {
    await db.query(
      `insert into table_requests (tenant_id, table_id, table_number, kind, note, visit_id, customer_id) values ($1,$2,$3,$4,$5,$6,$7)
       on conflict (table_id, kind, (coalesce(visit_id, ''))) where resolved_at is null
       do update set note = excluded.note, customer_id = excluded.customer_id`,
      [tenantId, table.tableId, table.number, kind, note || null, diner.visit, diner.customerId]);
    await publish(db, { tenantId, kind: "table.request" });
  });
}
export const openRequests = (tenantId: string) => withTenant(tenantId, (db) => db.query<TableRequest>(
  `select r.id, r.table_number as "tableNumber", r.kind, r.note, r.created_at as "createdAt",
     coalesce(b.due, 0)::int as due, coalesce(b.orders, 0)::int as orders, s.currency
   from table_requests r join restaurant_settings s on s.tenant_id=r.tenant_id
   left join lateral (
     select sum(total) as due, count(*) as orders from orders
     where r.kind='bill' and payment_status='unpaid' and ${onBill("r.visit_id", "r.customer_id")}
   ) b on true where r.resolved_at is null order by r.created_at`));

export const resolveRequest = (tenantId: string, userId: string, id: string) => withTenant(tenantId, async (db) => {
  const rows = await db.query("update table_requests set resolved_at=now(), resolved_by=$2 where id=$1 and resolved_at is null returning id", [id, userId]);
  if (!rows.length) throw notFound("Request");
  await publish(db, { tenantId, kind: "table.request" });
});

export interface ReviewRow { id: string; author: string; rating: number; body: string; published: boolean; createdAt: string; orderNumber: number | null }

/** Only someone holding a served order's private link can review it, once. Staff decide what is published. */
export function addReview(tenantId: string, token: string, input: { rating: number; body: string; author?: string }) {
  return withTenant(tenantId, async (db) => {
    const [order] = await db.query<{ id: string; status: string; name: string | null }>(
      "select id, status, customer_name as name from orders where tracking_token=$1", [token]);
    if (!order) throw notFound("Order");
    if (!["served", "completed"].includes(order.status)) throw new AppError("too_early", "You can review an order once you’ve had it.", 409);
    const author = (input.author || order.name || "Guest").split(" ")[0].slice(0, 40);
    const rows = await db.query(
      `insert into reviews (tenant_id, author, rating, body, order_id) values ($1,$2,$3,$4,$5)
       on conflict (order_id) where order_id is not null do nothing returning id`, [tenantId, author, input.rating, input.body, order.id]);
    if (!rows.length) throw new AppError("already_reviewed", "This order already has a review. Thank you!", 409);
  });
}
export const allReviews = (tenantId: string) => withTenant(tenantId, (db) => db.query<ReviewRow>(
  `select r.id, r.author, r.rating, r.body, r.published, r.created_at as "createdAt", o.number as "orderNumber"
   from reviews r left join orders o on o.id=r.order_id order by r.published, r.created_at desc limit 100`));

export const publishReview = (tenantId: string, userId: string, id: string, published: boolean) => withTenant(tenantId, async (db) => {
  const rows = await db.query("update reviews set published=$2 where id=$1 returning id", [id, published]);
  if (!rows.length) throw notFound("Review");
  await audit(db, tenantId, userId, "review.publish", "review", id, { published });
});

/** A past order as cart lines against today's menu. Anything gone or sold out is left out and counted. */
export function reorderLines(tenantId: string, token: string) {
  return withTenant(tenantId, async (db) => {
    const [order] = await db.query<{ id: string }>("select id from orders where tracking_token=$1", [token]);
    if (!order) throw notFound("Order");
    const rows = await db.query<{ id: string; itemId: string | null; variant: string | null; quantity: number; notes: string | null }>(
      `select id, item_id as "itemId", variant_name as variant, quantity, notes from order_items where order_id=$1 order by sort`, [order.id]);
    const modifiers = await db.query<{ line: string; group: string; name: string }>(
      `select m.order_item_id as line, m.group_name as "group", m.name from order_item_modifiers m
       join order_items i on i.id=m.order_item_id where i.order_id=$1`, [order.id]);
    const menu = await readMenu(db);
    const lines = rows.flatMap((row) => {
      const item = menu.items.find((i) => i.id === row.itemId);
      if (!item?.available) return [];
      const variant = item.variants.find((v) => v.name === row.variant);
      if (item.variants.length && !variant) return [];
      const picked = modifiers.filter((m) => m.line === row.id);
      const options = picked.map((m) => item.groups.find((g) => g.name === m.group)?.options.find((o) => o.name === m.name && o.available));
      if (options.some((o) => !o) || item.groups.some((g) => options.filter((o) => g.options.includes(o!)).length < g.min)) return [];
      const addOnIds = options.map((o) => o!.id);
      return [{
        itemId: item.id, variantId: variant?.id ?? null, addOnIds, quantity: row.quantity, notes: row.notes ?? undefined,
        name: item.name, detail: [variant?.name, ...picked.map((m) => m.name)].filter(Boolean).join(" · "), preview: unitPrice(item, variant?.id, addOnIds),
      }];
    });
    return { lines, missing: rows.length - lines.length };
  });
}

export interface PastOrder { number: number; token: string; type: OrderType; createdAt: string; status: string; total: number; currency: string; items: string; pointsEarned: number; reviewed: boolean }

export const customerOrders = (tenantId: string, customerId: string) => withTenant(tenantId, (db) => db.query<PastOrder>(
  `select o.number, o.tracking_token as token, o.type, o.created_at as "createdAt", o.status, o.total, o.currency,
     (select string_agg(i.quantity || '× ' || i.name, ', ' order by i.sort) from order_items i where i.order_id=o.id) as items,
     o.points_earned as "pointsEarned", exists (select 1 from reviews r where r.order_id=o.id) as reviewed
   from orders o where o.customer_id=$1 order by o.created_at desc limit 20`, [customerId]));
