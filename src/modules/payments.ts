import { withTenant, type Db } from "@/db/client";
import { AppError, notFound } from "@/lib/errors";
import { createSession, getSession, onlinePayments, type CheckoutSession } from "@/lib/stripe";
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

/** Records a payment Stripe confirms. The amount must match what we asked for. Safe to call more than once.
 *  An order cancelled in the meantime is still marked paid, so staff can see the money needs returning. */
async function settle(db: Db, tenantId: string, order: Payable, session: CheckoutSession) {
  if (order.paymentStatus === "paid" || session.payment_status !== "paid" || session.metadata.order_id !== order.id) return false;
  if (session.amount_total !== order.total || session.currency !== order.currency.toLowerCase())
    throw new AppError("amount_mismatch", "The payment doesn’t match this order. Please ask a member of staff.", 409);
  await db.query(
    "update orders set payment_method='online', payment_status='paid', paid_at=now(), payment_reference=$2, updated_at=now() where id=$1",
    [order.id, session.id]);
  await publish(db, { tenantId, orderId: order.id, kind: "order.updated" });
  return true;
}

/** Returns Stripe's payment page for this order, reusing one that is still open so nobody is charged twice. */
export function startOnlinePayment(tenantId: string, token: string, returnUrl: string): Promise<{ url: string | null }> {
  if (!onlinePayments()) throw new AppError("no_online_payment", "Online card payment isn’t set up here. Please pay at the restaurant.", 409);
  return withTenant(tenantId, async (db) => {
    const order = await byToken(db, token);
    if (order.paymentStatus === "paid") return { url: null };
    if (closed(order.status)) throw new AppError("order_closed", "This order was not accepted, so there is nothing to pay.", 409);
    if (order.reference) {
      const previous = await getSession(order.reference);
      if (await settle(db, tenantId, order, previous)) return { url: null };
      if (previous.status === "open" && previous.amount_total === order.total) return { url: previous.url };
    }
    const session = await createSession({
      amount: order.total, currency: order.currency, description: `Order #${order.number}`, returnUrl,
      metadata: { order_id: order.id, tenant_id: tenantId },
      idempotencyKey: `${order.id}:${order.reference ?? "first"}`,
    });
    await db.query("update orders set payment_method='online', payment_reference=$2, updated_at=now() where id=$1", [order.id, session.id]);
    await publish(db, { tenantId, orderId: order.id, kind: "order.updated" });
    return { url: session.url };
  });
}

/** Asks Stripe directly whether the guest paid, for when its webhook hasn't arrived (or can't, as on localhost). */
export function checkOnlinePayment(tenantId: string, token: string) {
  return withTenant(tenantId, async (db) => {
    const order = await byToken(db, token);
    if (order.paymentStatus === "unpaid" && order.reference && onlinePayments()) await settle(db, tenantId, order, await getSession(order.reference));
  });
}

/** Called from the verified webhook. */
export function settleFromWebhook(session: CheckoutSession) {
  const { tenant_id: tenantId, order_id: orderId } = session.metadata ?? {};
  if (!tenantId || !orderId) return Promise.resolve(false);
  return withTenant(tenantId, async (db) => {
    const [order] = await db.query<Payable>(`select ${columns} from orders where id=$1 for update`, [orderId]);
    return order ? settle(db, tenantId, order, session) : false;
  });
}

/** Cash or card taken in person. */
export function recordPayment(tenantId: string, userId: string, orderId: string, method: "cash" | "card") {
  return withTenant(tenantId, async (db) => {
    const [order] = await db.query<Payable>(`select ${columns} from orders where id=$1 for update`, [orderId]);
    if (!order) throw notFound("Order");
    if (order.paymentStatus === "paid") throw new AppError("already_paid", "This order is already marked as paid.", 409);
    if (closed(order.status)) throw new AppError("order_closed", "A rejected or cancelled order can’t be paid.", 409);
    await db.query("update orders set payment_method=$2, payment_status='paid', paid_at=now(), paid_by=$3, updated_at=now() where id=$1", [order.id, method, userId]);
    await audit(db, tenantId, userId, "order.paid", "order", order.id, { method, total: order.total });
    await publish(db, { tenantId, orderId: order.id, kind: "order.updated" });
  });
}
