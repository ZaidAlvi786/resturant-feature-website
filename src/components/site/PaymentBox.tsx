"use client";
/** What the guest owes and how: pay at the restaurant, or by card on the provider's page. */
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatMoney } from "@/lib/money";
import type { TrackedOrder } from "@/modules/orders";

export function PaymentBox({ order, token, reload }: { order: TrackedOrder; token: string; reload(): unknown }) {
  // Eating in, everything is paid together from the bill.
  const onBill = order.type === "dine_in";
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const paid = order.paymentStatus === "paid";
  const closed = order.status === "rejected" || order.status === "cancelled";
  const url = `/api/orders/${token}/payment`;

  // Coming back from the payment page: confirm with the provider rather than trusting the address bar.
  const waiting = order.paymentMethod === "online" && !paid && order.onlinePayment;
  useEffect(() => {
    if (waiting) api(url, "POST", { action: "check" }).then(reload).catch(() => {});
  }, [waiting, url, reload]);

  async function pay() {
    setBusy(true);
    setProblem("");
    try {
      const { url: page } = await api<{ url: string | null }>(url, "POST", { action: "start" });
      if (page) location.assign(page);
      else await reload();
    } catch (e) { setProblem((e as Error).message); }
    setBusy(false);
  }

  if (closed && !paid) return null;
  const total = formatMoney(order.total, order.currency);
  const how = order.type === "dine_in"
    ? { cash: `Pay ${total} in cash at your table.`, card: `Our staff will bring the card machine to your table for ${total}.`, online: `${total} to pay online.` }
    : { cash: `Pay ${total} in cash when you get your order.`, card: `Pay ${total} by card when you get your order.`, online: `${total} to pay online.` };
  return (
    <div className="card mt-6 p-5 text-sm">
      <p className="flex items-center justify-between gap-3">
        <b>Payment</b>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${paid ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>{paid ? "Paid" : "Not paid yet"}</span>
      </p>
      <p className="mt-2 text-muted">
        {paid ? (closed ? `You paid ${total}. Please ask the restaurant for your refund.` : `${total} received${order.paymentMethod === "online" ? " online" : ""}. Thank you.`) : how[order.paymentMethod]}
      </p>
      {onBill && !closed && <Link href="/bill" className="btn btn-primary mt-3 w-full">{paid ? "View your bill" : "View bill and pay"}</Link>}
      {!onBill && !paid && !closed && order.onlinePayment && <Button variant="primary" className="mt-3 w-full" disabled={busy} onClick={pay}>{busy ? "Opening…" : `Pay ${total} by card now`}</Button>}
      {problem && <p role="alert" className="mt-2 font-semibold text-accent">{problem}</p>}
    </div>
  );
}
