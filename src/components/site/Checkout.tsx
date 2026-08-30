"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CartLines, useCart } from "@/components/cart/CartProvider";
import { api } from "@/lib/client";
import { formatMoney } from "@/lib/money";
import type { OrderType, Totals } from "@/modules/types";

const labels: Record<OrderType, string> = { dine_in: "Dine in", takeaway: "Pickup", delivery: "Delivery" };

export function Checkout({ enabled }: { enabled: Record<OrderType, boolean> }) {
  const router = useRouter();
  const { lines, ready, currency, tableNumber, clear } = useCart();
  const types = (Object.keys(labels) as OrderType[]).filter((t) => enabled[t] && (t !== "dine_in" || tableNumber));
  const [type, setType] = useState<OrderType>(types[0] ?? "takeaway");
  const [promo, setPromo] = useState("");
  const [applied, setApplied] = useState("");
  const [totals, setTotals] = useState<Totals | null>(null);
  const [problem, setProblem] = useState("");
  // Kept apart from `problem`: dropping the bad code re-quotes, which clears `problem` again.
  const [promoProblem, setPromoProblem] = useState("");
  const [sending, setSending] = useState(false);
  const attempt = useRef({ signature: "", key: "" });

  const payload = { type, promoCode: applied || undefined, lines: lines.map(({ itemId, variantId, addOnIds, quantity, notes }) => ({ itemId, variantId, addOnIds, quantity, notes })) };
  const signature = JSON.stringify(payload);

  useEffect(() => {
    if (!ready || !lines.length) return;
    let live = true;
    setTotals(null);
    api<{ totals: Totals }>("/api/quote", "POST", JSON.parse(signature))
      .then((q) => { if (live) { setTotals(q.totals); setProblem(""); } })
      .catch((e) => {
        if (!live) return;
        if (e.code === "invalid_promo") { setPromoProblem(e.message); setApplied(""); }
        else setProblem(e.message);
      });
    return () => { live = false; };
  }, [signature, ready, lines.length]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    // Retrying the same cart reuses the key, so a flaky connection can't create two orders.
    const request = JSON.stringify([signature, form]);
    if (attempt.current.signature !== request) attempt.current = { signature: request, key: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}` };
    setSending(true);
    try {
      const order = await api<{ number: number; trackingToken: string }>("/api/orders", "POST", { ...payload, ...form, idempotencyKey: attempt.current.key });
      const recent = JSON.parse(localStorage.getItem("orders") ?? "[]");
      localStorage.setItem("orders", JSON.stringify([{ token: order.trackingToken, number: order.number }, ...recent].slice(0, 5)));
      router.push(`/order/${order.trackingToken}`);
      clear();
    } catch (err) {
      setProblem((err as Error).message);
      setSending(false);
    }
  }

  if (!ready) return <p className="p-16 text-center text-muted">Loading your order…</p>;
  if (!lines.length && !sending)
    return <div className="p-16 text-center"><h1 className="h-display text-3xl">Your order is empty</h1><Link href="/menu" className="btn btn-primary mt-5">Browse the menu</Link></div>;

  const row = (label: string, value: number, show = value !== 0) => show && <div className="flex justify-between"><dt className="text-muted">{label}</dt><dd>{formatMoney(value, currency)}</dd></div>;
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-8 md:grid-cols-2">
      <section className="space-y-3"><h1 className="h-display text-4xl">Review your order</h1><CartLines /><Link href="/menu" className="inline-block text-sm text-muted">+ Add more</Link></section>
      <form method="post" onSubmit={submit} className="card space-y-4 self-start p-5">
        <div role="group" aria-label="Order type" className="flex gap-2">
          {types.map((t) => <button type="button" key={t} aria-pressed={t === type} onClick={() => setType(t)} className={`btn btn-sm flex-1 ${t === type ? "btn-primary" : "btn-ghost"}`}>{labels[t]}{t === "dine_in" && ` · Table ${tableNumber}`}</button>)}
        </div>
        {!tableNumber && enabled.dine_in && <p className="text-xs text-muted">Eating with us? Scan the QR code on your table to order to your seat.</p>}
        <label className="block"><span className="label">Your name{type === "dine_in" && " (optional)"}</span><input name="customerName" className="field" autoComplete="name" required={type !== "dine_in"} maxLength={80} /></label>
        {type !== "dine_in" && <label className="block"><span className="label">Phone</span><input name="customerPhone" type="tel" className="field" autoComplete="tel" required maxLength={30} /></label>}
        {type === "delivery" && <label className="block"><span className="label">Delivery address</span><textarea name="deliveryAddress" className="field" rows={2} required maxLength={300} /></label>}
        <label className="block"><span className="label">Anything we should know?</span><textarea name="notes" className="field" rows={2} maxLength={300} /></label>
        <div className="flex gap-2">
          <input aria-label="Discount code" placeholder="Discount code" value={promo} onChange={(e) => { setPromo(e.target.value.toUpperCase()); setPromoProblem(""); }} className="field" maxLength={30} />
          <button type="button" className="btn btn-ghost" onClick={() => { setProblem(""); setPromoProblem(""); setApplied(promo); }}>Apply</button>
        </div>
        {promoProblem && <p role="alert" className="text-sm font-semibold text-accent">{promoProblem}</p>}
        <dl className="space-y-1 border-t border-line pt-3 text-sm">
          {totals ? <>
            {row("Subtotal", totals.subtotal, true)}{row("Discount", -totals.discount)}{row("Service charge", totals.serviceCharge)}
            {row("Delivery", totals.deliveryFee)}{row("Tax", totals.tax)}
            <div className="flex justify-between pt-2 text-lg font-bold"><dt>Total</dt><dd>{formatMoney(totals.total, currency)}</dd></div>
          </> : !problem && <p className="text-muted">Calculating…</p>}
        </dl>
        {problem && <p role="alert" className="text-sm font-semibold text-accent">{problem}</p>}
        <button className="btn btn-primary w-full" disabled={!totals || sending || !types.length}>{sending ? "Sending…" : "Place order"}</button>
        <p className="text-center text-xs text-muted">{type === "dine_in" ? "Pay at the restaurant." : "Pay on collection or delivery."}</p>
      </form>
    </div>
  );
}
