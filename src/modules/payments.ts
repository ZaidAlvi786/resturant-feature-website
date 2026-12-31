import { withTenant, type Db } from "@/db/client";
import { AppError, notFound } from "@/lib/errors";
import { createSession, expireSession, getSession, onlinePayments, type CheckoutSession } from "@/lib/stripe";
import { sha256 } from "@/lib/crypto";
import { onBill, type Diner } from "./bill";
import { publish } from "./events";
import { audit } from "./settings";

interface Payable {
  id: string; number: number; total: number; currency: string; status: string;
  paymentStatus: "unpaid" | "paid"; reference: string | null;
}
const columns = `id, number, total, currency, status, payment_status as "paymentStatus", payment_reference as reference`;
const closed = (status: string) => status === "rejected" || status === "cancelled";

async function byToken(db: Db, token: string) {
  const [order] = await db.query<Payable>(`select ${columns} from orders where tracking_token=$1 for update`, [token]);
  if (!order) throw notFound("Order");
  return order;
}

/** Records a payment Stripe confirms, on every order that payment page was for. The amount must match their total.
 *  Safe to call more than once. An order cancelled in the meantime is still marked paid, so staff can see the money
 *  needs returning. */
async function settle(db: Db, tenantId: string, session: CheckoutSession) {
  if (session.payment_status !== "paid") return false;
  const orders = await db.query<Payable>(`select ${columns} from orders where payment_reference=$1 for update`, [session.id]);
  const unpaid = orders.filter((o) => o.paymentStatus === "unpaid");
  if (!unpaid.length) return false;
  if (session.amount_total !== sum(orders) || session.currency !== orders[0].currency.toLowerCase())
    throw new AppError("amount_mismatch", "The payment doesn’t match this order. Please ask a member of staff.", 409);
  for (const order of unpaid) {
    await db.query("update orders set payment_method='online', payment_status='paid', paid_at=now(), updated_at=now() where id=$1", [order.id]);
    await publish(db, { tenantId, orderId: order.id, kind: "order.updated" });
  }
  return true;
}
const sum = (orders: Payable[]) => orders.reduce((s, o) => s + o.total, 0);
const references = (orders: Payable[]) => [...new Set(orders.flatMap((o) => (o.reference ? [o.reference] : [])))];

/** Returns one payment page for these unpaid orders, reusing an identical one that is still open. Any other open page
 *  for them is closed first, so nobody can be charged twice. `url` is null when an earlier payment turns out to have landed. */
async function payTogether(db: Db, tenantId: string, orders: Payable[], description: string, returnUrl: string): Promise<{ url: string | null }> {
  const amount = sum(orders);
  for (const reference of references(orders)) {
    const previous = await getSession(reference);
    if (await settle(db, tenantId, previous)) return { url: null };
    if (previous.status !== "open") continue;
    if (orders.every((o) => o.reference === reference) && previous.amount_total === amount) return { url: previous.url };
    await expireSession(reference);
  }
  const session = await createSession({
    amount, currency: orders[0].currency, description, returnUrl,
    metadata: { tenant_id: tenantId },
    idempotencyKey: sha256(orders.map((o) => `${o.id}:${o.reference ?? "first"}`).join()),
  });
  for (const order of orders) {
    await db.query("update orders set payment_method='online', payment_reference=$2, updated_at=now() where id=$1", [order.id, session.id]);
    await publish(db, { tenantId, orderId: order.id, kind: "order.updated" });
  }
  return { url: session.url };
}

function assertOnline() {
  if (!onlinePayments()) throw new AppError("no_online_payment", "Online card payment isn’t set up here. Please pay at the restaurant.", 409);
}

export function startOnlinePayment(tenantId: string, token: string, returnUrl: string): Promise<{ url: string | null }> {
  assertOnline();
  return withTenant(tenantId, async (db) => {
    const order = await byToken(db, token);
    if (order.paymentStatus === "paid") return { url: null };
    if (closed(order.status)) throw new AppError("order_closed", "This order was not accepted, so there is nothing to pay.", 409);
    return payTogether(db, tenantId, [order], `Order #${order.number}`, returnUrl);
  });
}

/** Asks Stripe directly whether the guest paid, for when its webhook hasn't arrived (or can't, as on localhost). */
export function checkOnlinePayment(tenantId: string, token: string) {
  return withTenant(tenantId, async (db) => {
    const order = await byToken(db, token);
    if (order.paymentStatus === "unpaid" && order.reference && onlinePayments()) await settle(db, tenantId, await getSession(order.reference));
  });
}

const unpaidOnBill = (db: Db, diner: Diner) => db.query<Payable>(
  `select ${columns} from orders where ${onBill("$1::text", "$2::uuid")} and payment_status='unpaid' order by created_at for update`,
  [diner.visit, diner.customerId]);

/** Everything the guest still owes, on one payment page. */
export function startBillPayment(tenantId: string, diner: Diner, returnUrl: string): Promise<{ url: string | null }> {
  assertOnline();
  return withTenant(tenantId, async (db) => {
    const orders = await unpaidOnBill(db, diner);
    if (!orders.length) return { url: null };
    return payTogether(db, tenantId, orders, `Your bill: ${orders.map((o) => `#${o.number}`).join(", ")}`, returnUrl);
  });
}

export function checkBillPayment(tenantId: string, diner: Diner) {
  return withTenant(tenantId, async (db) => {
    if (!onlinePayments()) return;
    for (const reference of references(await unpaidOnBill(db, diner))) await settle(db, tenantId, await getSession(reference));
  });
}

/** Called from the verified webhook. */
export function settleFromWebhook(session: CheckoutSession) {
  const tenantId = session.metadata?.tenant_id;
  if (!tenantId) return Promise.resolve(false);
  return withTenant(tenantId, (db) => settle(db, tenantId, session));
}

/** Once staff have the money, any payment page still open for it is closed. Best effort: it expires by itself anyway. */
function closePages(db: Db, orders: Payable[]) {
  if (onlinePayments()) for (const reference of references(orders)) db.afterCommit?.(() => expireSession(reference).then(() => {}, () => {}));
}

async function takeInPerson(db: Db, tenantId: string, userId: string, order: Payable, method: "cash" | "card") {
  await db.query("update orders set payment_method=$2, payment_status='paid', paid_at=now(), paid_by=$3, updated_at=now() where id=$1", [order.id, method, userId]);
  await audit(db, tenantId, userId, "order.paid", "order", order.id, { method, total: order.total });
  await publish(db, { tenantId, orderId: order.id, kind: "order.updated" });
}

/** Cash or card taken in person. */
export function recordPayment(tenantId: string, userId: string, orderId: string, method: "cash" | "card") {
  return withTenant(tenantId, async (db) => {
    const [order] = await db.query<Payable>(`select ${columns} from orders where id=$1 for update`, [orderId]);
    if (!order) throw notFound("Order");
    if (order.paymentStatus === "paid") throw new AppError("already_paid", "This order is already marked as paid.", 409);
    if (closed(order.status)) throw new AppError("order_closed", "A rejected or cancelled order can’t be paid.", 409);
    await takeInPerson(db, tenantId, userId, order, method);
    closePages(db, [order]);
  });
}

/** A whole bill taken in person, from the guest's request for it. */
export function recordBillPayment(tenantId: string, userId: string, requestId: string, method: "cash" | "card") {
  return withTenant(tenantId, async (db) => {
    const [request] = await db.query<{ visit: string | null; customerId: string | null }>(
      `update table_requests set resolved_at=now(), resolved_by=$2 where id=$1 and kind='bill' and resolved_at is null
       returning visit_id as visit, customer_id as "customerId"`, [requestId, userId]);
    if (!request) throw notFound("Request");
    const orders = await unpaidOnBill(db, request);
    for (const order of orders) await takeInPerson(db, tenantId, userId, order, method);
    closePages(db, orders);
    await publish(db, { tenantId, kind: "table.request" });
  });
}
