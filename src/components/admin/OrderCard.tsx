"use client";
import { Button } from "@/components/ui/Button";
import { ask } from "@/components/Dialog";
import { formatMoney } from "@/lib/money";
import { allowedNext, statusLabel } from "@/modules/order-state";
import type { OrderView } from "@/modules/orders";
import type { OrderStatus } from "@/modules/types";
import { useAction, useAdmin } from "./Shell";

export const statusColor: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-900", confirmed: "bg-sky-100 text-sky-900", preparing: "bg-violet-100 text-violet-900",
  ready: "bg-emerald-100 text-emerald-900", served: "bg-teal-100 text-teal-900", completed: "bg-stone-200 text-stone-800",
  rejected: "bg-red-100 text-red-900", cancelled: "bg-red-100 text-red-900",
};
export const where = (o: OrderView) => (o.tableNumber ? `Table ${o.tableNumber}` : o.type === "delivery" ? "Delivery" : "Pickup");
const verbs: Partial<Record<OrderStatus, string>> = { confirmed: "Confirm", preparing: "Start preparing", ready: "Mark ready", served: "Mark served", completed: "Complete", rejected: "Reject", cancelled: "Cancel" };

export function OrderCard({ order, onChange }: { order: OrderView; onChange(): void }) {
  const { role, currency } = useAdmin();
  const { run, busy } = useAction(onChange);

  const closed = order.status === "rejected" || order.status === "cancelled";
  const paid = order.paymentStatus === "paid";
  const canTakeMoney = role !== "kitchen" && !paid && !closed;

  async function takePayment() {
    const method = await ask({
      title: `Take payment for #${order.number}`, body: `${formatMoney(order.total, currency)}. Choose how the guest actually paid.`,
      choices: [{ value: "cash", label: "Paid in cash" }, { value: "card", label: "Paid by card" }],
    });
    if (method) await run(`/api/admin/orders/${order.id}/payment`, "POST", { method });
  }

  async function move(status: OrderStatus) {
    const extra: { reason?: string; estimatedMinutes?: number } = {};
    if (status === "rejected" || status === "cancelled") {
      const reason = await ask({
        title: `${status === "rejected" ? "Reject" : "Cancel"} order #${order.number}?`,
        body: paid ? "This order is already paid. You will need to refund the guest." : undefined,
        input: { label: "Reason (the guest will see this)", required: status === "rejected" }, confirm: status === "rejected" ? "Reject order" : "Cancel order", danger: true,
      });
      if (reason === null || (status === "rejected" && !reason)) return;
      extra.reason = reason || undefined;
    }
    if (status === "confirmed") {
      const value = await ask({ title: `Confirm order #${order.number}`, input: { label: "Estimated minutes (optional)", type: "number", max: 240 }, confirm: "Confirm order" });
      if (value === null) return;
      if (Number(value) > 0) extra.estimatedMinutes = Math.min(240, Math.round(Number(value)));
    }
    if (status === "completed" && !paid && await ask({ title: "Complete an unpaid order?", body: `#${order.number} hasn’t been marked as paid.`, confirm: "Complete anyway" }) === null) return;
    await run(`/api/admin/orders/${order.id}`, "PATCH", { status, ...extra });
  }

  return (
    <article className="card flex flex-col gap-3 p-4">
      <header className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold">#{order.number} · {where(order)}</p>
          <p className="text-xs text-muted">{new Date(order.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusColor[order.status]}`}>{statusLabel(order.status, order.type)}</span>
      </header>
      {(order.customerName || order.customerPhone) && <p className="text-sm">{order.customerName} {order.customerPhone && <a className="text-muted" href={`tel:${order.customerPhone}`}>{order.customerPhone}</a>}</p>}
      {order.deliveryAddress && <p className="text-sm text-muted">{order.deliveryAddress}</p>}
      <ul className="flex-1 space-y-1 border-t border-line pt-3 text-sm">
        {order.items.map((i, n) => (
          <li key={n}><b>{i.quantity}× {i.name}</b> <span className="text-muted">{[i.variantName, ...i.modifiers].filter(Boolean).join(", ")}</span>{i.notes && <p className="rounded bg-amber-100 px-2 py-0.5 text-amber-900">{i.notes}</p>}</li>
        ))}
      </ul>
      {order.notes && <p className="rounded bg-amber-100 px-2 py-1 text-sm text-amber-900">{order.notes}</p>}
      {order.statusReason && <p className="text-xs text-muted">Reason: {order.statusReason}</p>}
      <p className="flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded-full px-2.5 py-1 font-semibold ${paid ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>{paid ? (closed ? "Paid: refund needed" : "Paid") : "Unpaid"}</span>
        <span className="text-muted">{{ cash: "Cash", card: "Card", online: "Online" }[order.paymentMethod]}</span>
        {canTakeMoney && <Button variant="ghost" size="sm" className="ml-auto" disabled={busy} onClick={takePayment}>Mark paid</Button>}
      </p>
      <footer className="flex flex-wrap items-center gap-2">
        <b className="mr-auto">{formatMoney(order.total, currency)}</b>
        {allowedNext(order.status, role).map((s) => (
          <Button key={s} disabled={busy} onClick={() => move(s)} size="sm" className={`${s === "rejected" || s === "cancelled" ? "btn-ghost text-red-700" : "btn-primary"}`}>{verbs[s]}</Button>
        ))}
      </footer>
    </article>
  );
}
