"use client";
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

  function move(status: OrderStatus) {
    const extra: { reason?: string; estimatedMinutes?: number } = {};
    if (status === "rejected" || status === "cancelled") {
      const reason = prompt(status === "rejected" ? "Why is this order rejected? The customer will see this." : "Reason for cancelling (the customer will see this)");
      if (reason === null || (status === "rejected" && !reason.trim())) return;
      extra.reason = reason.trim() || undefined;
    }
    if (status === "confirmed") {
      const value = prompt("Estimated minutes (leave empty to show no estimate)", "");
      if (value === null) return;
      if (/^\d+$/.test(value.trim()) && Number(value) > 0) extra.estimatedMinutes = Math.min(240, Number(value));
    }
    void run(`/api/admin/orders/${order.id}`, "PATCH", { status, ...extra });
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
      <footer className="flex flex-wrap items-center gap-2">
        <b className="mr-auto">{formatMoney(order.total, currency)}</b>
        {allowedNext(order.status, role).map((s) => (
          <button key={s} disabled={busy} onClick={() => move(s)} className={`btn btn-sm ${s === "rejected" || s === "cancelled" ? "btn-ghost text-red-700" : "btn-primary"}`}>{verbs[s]}</button>
        ))}
      </footer>
    </article>
  );
}
