"use client";
import { Button } from "@/components/ui/Button";
import { motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { ask } from "@/components/Dialog";
import { OrderStage } from "@/components/site/OrderStage";
import { PaymentBox } from "@/components/site/PaymentBox";
import { ReadyAlert } from "@/components/site/ReadyAlert";
import { ReorderButton } from "@/components/site/ReorderButton";
import { ReviewForm } from "@/components/site/ReviewForm";
import { api, useApi, useLive } from "@/lib/client";
import { formatMoney } from "@/lib/money";
import { statusLabel } from "@/modules/order-state";
import type { TrackedOrder } from "@/modules/orders";
import type { OrderStatus } from "@/modules/types";

const steps: OrderStatus[] = ["pending", "confirmed", "preparing", "ready", "served", "completed"];

export function Tracker({ token }: { token: string }) {
  const { data: order, error, reload } = useApi<TrackedOrder>(`/api/orders/${token}`);
  // A finished, rejected or cancelled order can't change again, so stop listening.
  const over = !!order && ["completed", "rejected", "cancelled"].includes(order.status) && !(order.paymentMethod === "online" && order.paymentStatus === "unpaid");
  const connected = useLive(order && !over ? `/api/orders/${token}/stream` : null, reload);
  const [cancelError, setCancelError] = useState("");

  if (!order) return <p className="p-16 text-center text-muted">{error ? error.message : "Loading your order…"}</p>;
  const stopped = order.status === "rejected" || order.status === "cancelled";
  const at = (s: OrderStatus) => order.history.find((h) => h.status === s)?.at;
  const time = (value?: string) => value && new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const index = steps.indexOf(order.status);
  const timeline = [
    { key: "placed", label: "Order placed", done: true, current: false, at: at("pending") },
    ...steps.map((s, i) => ({
      key: s, label: statusLabel(s, order.type), current: order.status === s,
      done: i < index || order.status === "completed", at: s === "pending" ? undefined : at(s),
    })),
  ];

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <p className="eyebrow">{order.tableNumber ? `Table ${order.tableNumber}` : order.type.replace("_", " ")}</p>
      <h1 className="h-display text-5xl">Order #{order.number}</h1>
      <motion.p key={order.status} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} aria-live="polite" className="mt-2 text-xl text-accent">{statusLabel(order.status, order.type)}</motion.p>
      {order.estimatedMinutes && !stopped && index >= 1 && index < 3 && <p className="text-sm text-muted">The kitchen estimated {order.estimatedMinutes} minutes from confirmation ({time(at("confirmed"))}).</p>}
      {!connected && !over && <p role="status" className="mt-2 text-xs text-muted">Reconnecting to live updates…</p>}

      {order.pointsEarned > 0 && !stopped && <p className="mt-2 text-sm text-muted">{order.status === "completed" ? `You earned ${order.pointsEarned} points.` : `You’ll earn ${order.pointsEarned} points when this order is completed.`}</p>}

      <OrderStage order={order} />
      <ReadyAlert number={order.number} status={order.status} />

      {stopped ? (
        <div role="alert" className="card mt-6 border-accent p-5">
          <p className="font-semibold">{order.status === "rejected" ? "The restaurant couldn’t take this order." : "This order was cancelled."}</p>
          {order.statusReason && <p className="mt-1 text-sm text-muted">{order.statusReason}</p>}
          <Link href="/menu" className="btn btn-primary mt-4">Back to the menu</Link>
        </div>
      ) : (
        <ol className="mt-8">
          {timeline.map((step, i) => (
            <li key={step.key} aria-current={step.current ? "step" : undefined} className="relative flex gap-4 pb-6 last:pb-0">
              {i < timeline.length - 1 && <span className={`absolute left-[11px] top-6 h-full w-0.5 ${step.done ? "bg-accent" : "bg-line"}`} />}
              <span className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs ${step.done ? "border-accent bg-accent text-accent-ink" : step.current ? "border-accent bg-bg" : "border-line bg-bg"}`}>
                {step.done ? "✓" : step.current && <motion.span animate={{ scale: [1, 1.7, 1] }} transition={{ repeat: Infinity, duration: 1.6 }} className="h-2 w-2 rounded-full bg-accent" />}
              </span>
              <span className={step.done || step.current ? "font-semibold" : "text-muted"}>{step.label}</span>
              <span className="ml-auto text-sm text-muted">{time(step.at)}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="card mt-8 p-5 text-sm">
        <ul className="space-y-3">
          {order.items.map((item, i) => (
            <li key={i} className="flex justify-between gap-3">
              <div><b>{item.quantity}× {item.name}</b><p className="text-xs text-muted">{[item.variantName, ...item.modifiers].filter(Boolean).join(" · ")}</p></div>
              <span>{formatMoney(item.lineTotal, order.currency)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex justify-between border-t border-line pt-3 text-base font-bold"><span>Total incl. charges</span><span>{formatMoney(order.total, order.currency)}</span></p>
      </div>

      <PaymentBox order={order} token={token} reload={reload} />
      {(order.status === "served" || order.status === "completed") && <ReviewForm token={token} done={order.reviewed} />}
      <ReorderButton token={token} className="mt-4 text-center" />

      {order.status === "pending" && order.paymentStatus === "unpaid" && (
        <Button variant="ghost" className="mt-4 w-full" onClick={async () => { if (await ask({ title: "Cancel this order?", body: "The kitchen hasn’t accepted it yet.", confirm: "Cancel order", cancel: "Keep it", danger: true }) !== null) await api(`/api/orders/${token}/cancel`, "POST").then(reload).catch((e) => setCancelError(e.message)); }}>Cancel order</Button>
      )}
      {cancelError && <p role="alert" className="mt-2 text-sm text-accent">{cancelError}</p>}
      <p className="mt-4 text-center text-xs text-muted">Keep this page’s link to check back any time.</p>
    </div>
  );
}
