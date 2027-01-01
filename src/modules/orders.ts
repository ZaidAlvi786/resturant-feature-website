import { onlinePayments } from "@/lib/stripe";
import { withTenant, type Db } from "@/db/client";
import { AppError, notFound } from "@/lib/errors";
import { randomToken } from "@/lib/crypto";
import { clock } from "@/lib/clock";
import { loyaltyFor } from "./customers";
import { pointsBalance, pointsFor, redeem } from "./points";
import { publish } from "./events";
import { openStatus } from "./hours";
import { readMenu } from "./menu";
import { canTransition } from "./order-state";
import { mealDealFor, priceLine, totalsFor } from "./pricing";
import { audit, readSettings } from "./settings";
import type { CartLine, OrderStatus, OrderType, PaymentMethod, PricedLine, Promo, Role, Settings, Totals } from "./types";

export interface TableContext { tableId: string; qrId: string; visit?: string | null }
export interface OrderRequest {
  type: OrderType; lines: CartLine[]; promoCode?: string; usePoints?: boolean; idempotencyKey: string;
  customerName?: string; customerPhone?: string; deliveryAddress?: string; notes?: string; paymentMethod?: PaymentMethod;
}

async function findPromo(db: Db, code: string | undefined, subtotal: number, lock: boolean): Promise<Promo | null> {
  if (!code) return null;
  const [promo] = await db.query<Promo>(
    `select code, title, kind, value, item_id as "itemId", min_subtotal as "minSubtotal" from promotions
     where code=$1 and active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())
       and (max_uses is null or used_count < max_uses) ${lock ? "for update" : ""}`, [code.trim().toUpperCase()]);
  if (!promo) throw new AppError("invalid_promo", "That code isn't valid right now.");
  if (subtotal < promo.minSubtotal) throw new AppError("invalid_promo", "Your order is below the minimum for that code.");
  return promo;
}

function assertOrderingOpen(settings: Settings, type: OrderType) {
  if (settings.orderingPaused) throw new AppError("ordering_paused", "Online ordering is paused right now. Please ask a member of staff.", 409);
  const enabled = { dine_in: settings.dineInEnabled, takeaway: settings.takeawayEnabled, delivery: settings.deliveryEnabled }[type];
  if (!enabled) throw new AppError("type_disabled", "That order type isn't available.", 409);
  const hours = openStatus(settings, clock.now());
  if (!hours.open) throw new AppError("closed", hours.message, 409);
}

async function price(db: Db, type: OrderType, lines: CartLine[], promoCode: string | undefined, lock: boolean, customerId: string | null, usePoints = false) {
  const settings = await readSettings(db);
  assertOrderingOpen(settings, type);
  const menu = await readMenu(db);
  const priced = lines.map((l) => priceLine(menu, l));
  const subtotal = priced.reduce((s, l) => s + l.lineTotal, 0);
  const promo = await findPromo(db, promoCode, subtotal, lock);
  // Locked while ordering, so two orders at once can't both spend the same loyalty reward.
  if (lock && customerId) await db.query("select 1 from customers where id=$1 for update", [customerId]);
  const loyalty = customerId ? await loyaltyFor(db, customerId, settings.loyaltyEvery, settings.loyaltyPercent) : null;
  const reward = loyalty?.rewardReady ? { label: "Loyalty reward", amount: Math.round((subtotal * loyalty.percent) / 100) } : null;
  const offers = [{ label: "Meal deal", amount: mealDealFor(priced, settings.mealDealPercent) }, ...(reward ? [reward] : [])];
  const offered = totalsFor(priced, settings, type, promo, offers);
  const balance = customerId && settings.pointsPerUnit ? await pointsBalance(db, customerId) : 0;
  const spend = redeem(balance, subtotal - offered.discount, settings);
  const used = usePoints ? spend.points : 0;
  const totals = used ? totalsFor(priced, settings, type, promo, offers, { label: `${used} points`, amount: spend.amount }) : offered;
  const earns = customerId ? pointsFor(totals.subtotal - totals.discount, settings.pointsPerUnit) : 0;
  return {
    settings, lines: priced, promo, totals, used, earns,
    // Null for guests and where points are switched off.
    points: customerId && settings.pointsPerUnit ? { balance, usable: spend.points, worth: spend.amount, earns, minimum: settings.pointsMin } : null,
    // The label says which offer won, before any points were added to it.
    usedPromo: !!promo && offered.discountLabel === promo.title, usedReward: offered.discountLabel === "Loyalty reward",
  };
}

export function quoteOrder(tenantId: string, input: { type: OrderType; lines: CartLine[]; promoCode?: string; usePoints?: boolean }, customerId: string | null = null) {
  return withTenant(tenantId, async (db) => {
    const q = await price(db, input.type, input.lines, input.promoCode, false, customerId, input.usePoints);
    return { points: q.points, lines: q.lines, totals: q.totals, currency: q.settings.currency, promo: q.promo && { code: q.promo.code, title: q.promo.title } };
  });
}

/** `table` comes from the signed QR cookie, never from the request body. */
export function createOrder(tenantId: string, input: OrderRequest, table: TableContext | null, account: string | null = null) {
  return withTenant(tenantId, async (db) => {
    if (input.paymentMethod === "online" && !onlinePayments()) throw new AppError("no_online_payment", "Online card payment isn’t set up here.");
    // Serialises order numbering per tenant, which also makes the duplicate check race-free.
    await db.query(
      `insert into order_counters (tenant_id) values ($1) on conflict (tenant_id) do update set last_number = order_counters.last_number`,
      [tenantId]);
    const [existing] = await db.query<{ number: number; trackingToken: string }>(
      `select number, tracking_token as "trackingToken" from orders where idempotency_key=$1`, [input.idempotencyKey]);
    if (existing) return { ...existing, duplicate: true };

    let tableRow: { id: string; number: number } | null = null;
    if (input.type === "dine_in") {
      if (!table) throw new AppError("no_table", "Scan the QR code on your table to order dine-in.", 403);
      [tableRow] = await db.query<{ id: string; number: number }>(
        `select t.id, t.number from dining_tables t join table_qr_codes q on q.table_id=t.id
         where t.id=$1 and q.id=$2 and q.active and q.revoked_at is null and not t.archived`, [table.tableId, table.qrId]);
      if (!tableRow) throw new AppError("qr_revoked", "This table's QR code is no longer active. Please ask a member of staff.", 403);
    } else if (!input.customerName || !input.customerPhone) {
      throw new AppError("contact_required", "Add your name and phone number.");
    }
    if (input.type === "delivery" && !input.deliveryAddress) throw new AppError("address_required", "Add a delivery address.");

    // A cap on orders the restaurant hasn't answered yet, so one number can't flood the kitchen screen.
    if (input.type !== "dine_in") {
      const [{ waiting }] = await db.query<{ waiting: number }>(
        `select count(*)::int as waiting from orders where status='pending' and payment_status='unpaid'
         and regexp_replace(customer_phone, '[^0-9]', '', 'g') = regexp_replace($1, '[^0-9]', '', 'g')`, [input.customerPhone]);
      if (waiting >= 5) throw new AppError("too_many", "You have several orders waiting already. Please call us before adding more.", 409);
    }

    const q = await price(db, input.type, input.lines, input.promoCode, true, account, input.usePoints);
    if (q.promo && q.usedPromo) await db.query("update promotions set used_count = used_count + 1 where code=$1", [q.promo.code]);

    let customerId = account;
    if (!customerId && input.customerPhone && input.customerName) {
      // Never overwrite an existing customer's details from an unverified phone number.
      const [c] = await db.query<{ id: string }>(
        `insert into customers (tenant_id, name, phone) values ($1,$2,$3)
         on conflict (tenant_id, phone) do update set phone = excluded.phone returning id`,
        [tenantId, input.customerName, input.customerPhone]);
      customerId = c.id;
    }

    const [{ number }] = await db.query<{ number: number }>(
      "update order_counters set last_number = last_number + 1 where tenant_id=$1 returning last_number as number", [tenantId]);
    const trackingToken = randomToken();
    const t: Totals = q.totals;
    const [order] = await db.query<{ id: string }>(
      `insert into orders (tenant_id, number, type, table_id, table_number, customer_id, customer_name, customer_phone,
        delivery_address, notes, currency, subtotal, discount, service_charge, tax, delivery_fee, total, promo_code,
        tracking_token, idempotency_key, payment_method, discount_label, loyalty_reward, visit_id, points_earned, points_used, payment_status) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27)
       returning id`,
      [tenantId, number, input.type, tableRow?.id ?? null, tableRow?.number ?? null, customerId, input.customerName || null,
        input.customerPhone || null, input.type === "delivery" ? input.deliveryAddress : null, input.notes || null,
        q.settings.currency, t.subtotal, t.discount, t.serviceCharge, t.tax, t.deliveryFee, t.total,
        q.usedPromo ? q.promo!.code : null, trackingToken, input.idempotencyKey, input.paymentMethod ?? "cash", t.discountLabel, q.usedReward, (input.type === "dine_in" && table?.visit) || null,
        // Nothing left to pay when points cover it all.
        q.earns, q.used, t.total === 0 ? "paid" : "unpaid"]);
    await insertLines(db, tenantId, order.id, q.lines);
    await db.query("insert into order_status_history (tenant_id, order_id, status) values ($1,$2,'pending')", [tenantId, order.id]);
    await db.query("insert into notifications (tenant_id, kind, payload) values ($1,'order.created',$2)",
      [tenantId, JSON.stringify({ orderId: order.id, number })]);
    await publish(db, { tenantId, orderId: order.id, kind: "order.created" });
    return { number, trackingToken, duplicate: false };
  });
}

async function insertLines(db: Db, tenantId: string, orderId: string, lines: PricedLine[]) {
  for (const [i, l] of lines.entries()) {
    const [row] = await db.query<{ id: string }>(
      `insert into order_items (tenant_id, order_id, item_id, name, category_name, variant_name, unit_price, quantity, line_total, notes, sort)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id`,
      [tenantId, orderId, l.itemId, l.name, l.categoryName, l.variantName, l.unitPrice, l.quantity, l.lineTotal, l.notes, i]);
    for (const m of l.modifiers)
      await db.query("insert into order_item_modifiers (tenant_id, order_item_id, group_name, name, price) values ($1,$2,$3,$4,$5)",
        [tenantId, row.id, m.group, m.name, m.price]);
  }
}

export interface OrderView extends Totals {
  id: string; number: number; type: OrderType; status: OrderStatus; tableNumber: number | null;
  customerName: string | null; customerPhone: string | null; deliveryAddress: string | null; notes: string | null;
  currency: string; estimatedMinutes: number | null; statusReason: string | null; createdAt: string;
  items: { name: string; variantName: string | null; quantity: number; lineTotal: number; notes: string | null; modifiers: string[] }[];
  history: { status: OrderStatus; at: string }[];
  paymentMethod: PaymentMethod; paymentStatus: "unpaid" | "paid"; pointsEarned: number;
}

/** What the status page needs to draw each dish. */
export interface TrackedDish { name: string; art: string | null; image: string | null; station: string | null; prepMinutes: number | null; layers: string[]; choices: string[] }
export interface TrackedOrder extends OrderView { dishes: TrackedDish[]; onlinePayment: boolean; reviewed: boolean }

const orderColumns = `id, number, type, status, table_number as "tableNumber", customer_name as "customerName",
  customer_phone as "customerPhone", delivery_address as "deliveryAddress", notes, currency, subtotal, discount, discount_label as "discountLabel",
  service_charge as "serviceCharge", tax, delivery_fee as "deliveryFee", total, estimated_minutes as "estimatedMinutes",
  status_reason as "statusReason", created_at as "createdAt",
  payment_method as "paymentMethod", payment_status as "paymentStatus", points_earned as "pointsEarned"`;

async function hydrate(db: Db, orders: Omit<OrderView, "items" | "history">[]): Promise<OrderView[]> {
  if (!orders.length) return [];
  const ids = orders.map((o) => o.id);
  const items = await db.query<OrderView["items"][number] & { id: string; orderId: string }>(
    `select id, order_id as "orderId", name, variant_name as "variantName", quantity, line_total as "lineTotal", notes
     from order_items where order_id = any($1::uuid[]) order by sort`, [ids]);
  const modifiers = await db.query<{ orderItemId: string; name: string }>(
    `select m.order_item_id as "orderItemId", m.name from order_item_modifiers m join order_items i on i.id=m.order_item_id
     where i.order_id = any($1::uuid[])`, [ids]);
  const history = await db.query<{ orderId: string; status: OrderStatus; at: string }>(
    `select order_id as "orderId", status, created_at as at from order_status_history where order_id = any($1::uuid[]) order by created_at`, [ids]);
  return orders.map((o) => ({
    ...o,
    items: items.filter((i) => i.orderId === o.id).map((i) => ({
      name: i.name, variantName: i.variantName, quantity: i.quantity, lineTotal: i.lineTotal, notes: i.notes,
      modifiers: modifiers.filter((m) => m.orderItemId === i.id).map((m) => m.name),
    })),
    history: history.filter((h) => h.orderId === o.id).map((h) => ({ status: h.status, at: h.at })),
  }));
}

/** Customer view, addressed only by the unguessable tracking token. Staff-only fields are removed. */
export function getTrackedOrder(tenantId: string, token: string) {
  return withTenant(tenantId, async (db) => {
    const rows = await db.query<Omit<OrderView, "items" | "history">>(`select ${orderColumns} from orders where tracking_token=$1`, [token]);
    if (!rows.length) throw notFound("Order");
    const [order] = await hydrate(db, rows);
    // Layers are looked up by group and option name, so a dish renamed since ordering just shows fewer of them.
    const dishes = await db.query<TrackedDish>(
      `select i.name, m.art, (select p.url from menu_item_images p where p.item_id=m.id order by p.sort limit 1) as image,
         m.prep_minutes as "prepMinutes",
         (select c.station from menu_categories c where c.id=m.category_id) as station,
         array(select a.layer from order_item_modifiers o
           join add_on_groups g on g.item_id=m.id and g.name=o.group_name
           join add_ons a on a.group_id=g.id and a.name=o.name
           where o.order_item_id=i.id and a.layer is not null order by g.sort, a.sort) as layers,
         array(select o.name from order_item_modifiers o where o.order_item_id=i.id) as choices
       from order_items i left join menu_items m on m.id=i.item_id where i.order_id=$1 order by i.sort`, [order.id]);
    const [review] = await db.query("select 1 from reviews where order_id=$1", [order.id]);
    return { ...order, dishes, reviewed: !!review, onlinePayment: onlinePayments(), customerPhone: null, deliveryAddress: null };
  });
}

export function cancelByCustomer(tenantId: string, token: string) {
  return withTenant(tenantId, async (db) => {
    const [order] = await db.query<{ id: string }>(
      "update orders set status='cancelled', updated_at=now() where tracking_token=$1 and status='pending' and payment_status='unpaid' returning id", [token]);
    if (!order) throw new AppError("too_late", "The restaurant has already started on this order, or it is paid. Please ask a member of staff.", 409);
    await db.query("insert into order_status_history (tenant_id, order_id, status, note) values ($1,$2,'cancelled','Cancelled by customer')", [tenantId, order.id]);
    await publish(db, { tenantId, orderId: order.id, kind: "order.updated" });
  });
}

export interface OrderFilter { status?: OrderStatus; type?: OrderType; from?: string; to?: string; open?: boolean }

export function listOrders(tenantId: string, f: OrderFilter = {}) {
  return withTenant(tenantId, async (db) => {
    const { timezone } = await readSettings(db);
    const rows = await db.query<Omit<OrderView, "items" | "history">>(
      `select ${orderColumns} from orders where
        ($1::text is null or status=$1) and ($2::text is null or type=$2)
        and ($3::date is null or (created_at at time zone $5)::date >= $3::date)
        and ($4::date is null or (created_at at time zone $5)::date <= $4::date)
        and (not $6::boolean or status in ('pending','confirmed','preparing','ready','served'))
       order by created_at desc limit 200`,
      [f.status ?? null, f.type ?? null, f.from ?? null, f.to ?? null, timezone, f.open ?? false]);
    return hydrate(db, rows);
  });
}

export function changeStatus(
  tenantId: string, actor: { userId: string; role: Role }, orderId: string,
  change: { status: OrderStatus; reason?: string; estimatedMinutes?: number },
) {
  return withTenant(tenantId, async (db) => {
    const [order] = await db.query<{ status: OrderStatus }>("select status from orders where id=$1 for update", [orderId]);
    if (!order) throw notFound("Order");
    if (!canTransition(order.status, change.status, actor.role))
      throw new AppError("invalid_transition", `An order that is ${order.status} can't be moved to ${change.status} by your role.`, 409);
    if (change.status === "rejected" && !change.reason) throw new AppError("reason_required", "Give a reason for rejecting the order.");
    await db.query(
      `update orders set status=$2, status_reason=coalesce($3,status_reason), estimated_minutes=coalesce($4,estimated_minutes), updated_at=now() where id=$1`,
      [orderId, change.status, change.reason ?? null, change.estimatedMinutes ?? null]);
    await db.query("insert into order_status_history (tenant_id, order_id, status, actor_user_id, note) values ($1,$2,$3,$4,$5)",
      [tenantId, orderId, change.status, actor.userId, change.reason ?? null]);
    await audit(db, tenantId, actor.userId, "order.status", "order", orderId, { from: order.status, to: change.status });
    await publish(db, { tenantId, orderId, kind: "order.updated" });
  });
}
