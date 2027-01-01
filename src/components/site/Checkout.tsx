"use client";
import { Checkbox, Radio, RadioGroup } from "@/components/ui/Choice";
import { Button } from "@/components/ui/Button";
import { Field, Input, TextArea } from "@/components/ui/Field";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CartLines, useCart } from "@/components/cart/CartProvider";
import { api } from "@/lib/client";
import { formatMoney } from "@/lib/money";
import type { Course, OrderType, PaymentMethod, Totals } from "@/modules/types";
import { Upsells, type Suggestion } from "@/components/site/Upsells";
import { GuideButton } from "@/components/site/Guide";

const labels: Record<OrderType, string> = { dine_in: "Dine in", takeaway: "Pickup", delivery: "Delivery" };

export function Checkout({ enabled, online, account, suggestions, courses, mealDeal }: {
  enabled: Record<OrderType, boolean>; online: boolean; account: { name: string; phone: string } | null;
  suggestions: Suggestion[]; courses: Record<string, Course>; mealDeal: number;
}) {
  const router = useRouter();
  const { lines, ready, currency, tableNumber, clear } = useCart();
  const types = (Object.keys(labels) as OrderType[]).filter((t) => enabled[t] && (t !== "dine_in" || tableNumber));
  const [type, setType] = useState<OrderType>(types[0] ?? "takeaway");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [promo, setPromo] = useState("");
  const [applied, setApplied] = useState("");
  const [totals, setTotals] = useState<Totals | null>(null);
  const [points, setPoints] = useState<{ balance: number; usable: number; worth: number; earns: number; minimum: number } | null>(null);
  const [usePoints, setUsePoints] = useState(false);
  const [problem, setProblem] = useState("");
  // Kept apart from `problem`: dropping the bad code re-quotes, which clears `problem` again.
  const [promoProblem, setPromoProblem] = useState("");
  const [sending, setSending] = useState(false);
  const attempt = useRef({ signature: "", key: "" });

  const payload = { type, usePoints, promoCode: applied || undefined, lines: lines.map(({ itemId, variantId, addOnIds, quantity, notes }) => ({ itemId, variantId, addOnIds, quantity, notes })) };
  const signature = JSON.stringify(payload);

  useEffect(() => {
    if (!ready || !lines.length) return;
    let live = true;
    setTotals(null);
    // Waits for a pause, so tapping + several times asks for one price, not several.
    const timer = setTimeout(() => api<{ totals: Totals; points: typeof points }>("/api/quote", "POST", JSON.parse(signature))
      .then((q) => { if (live) { setTotals(q.totals); setPoints(q.points); setProblem(""); } })
      .catch((e) => {
        if (!live) return;
        if (e.code === "invalid_promo") { setPromoProblem(e.message); setApplied(""); }
        else setProblem(e.message);
      }), 250);
    return () => { live = false; clearTimeout(timer); };
  }, [signature, ready, lines.length]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    // Retrying the same cart reuses the key, so a flaky connection can't create two orders.
    const request = JSON.stringify([signature, form, method]);
    if (attempt.current.signature !== request) attempt.current = { signature: request, key: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}` };
    setSending(true);
    try {
      const order = await api<{ number: number; trackingToken: string }>("/api/orders", "POST", { ...payload, ...form, paymentMethod: method, idempotencyKey: attempt.current.key });
      const recent = JSON.parse(localStorage.getItem("orders") ?? "[]");
      localStorage.setItem("orders", JSON.stringify([{ token: order.trackingToken, number: order.number }, ...recent].slice(0, 5)));
      if (method === "online") {
        // The order exists now. If the payment page can't open, the order page offers to try again.
        const page = await api<{ url: string | null }>(`/api/orders/${order.trackingToken}/payment`, "POST", { action: "start" }).catch(() => null);
        if (page?.url) { clear(); location.assign(page.url); return; }
      }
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
      <section className="space-y-3"><h1 className="h-display text-4xl">Review your order</h1><CartLines /><Link href="/menu" className="inline-block text-sm text-muted">+ Add more</Link>
        <Upsells suggestions={suggestions} courses={courses} mealDeal={mealDeal} />
        {!account && <p className="text-sm text-muted"><Link href="/account" className="underline">Sign in</Link> to save this order and collect rewards.</p>}
      </section>
      <form method="post" onSubmit={submit} className="card space-y-4 self-start p-5">
        <div role="group" aria-label="Order type" className="flex gap-2">
          {types.map((t) => <Button type="button" key={t} aria-pressed={t === type} onClick={() => setType(t)} variant={t === type ? "primary" : "ghost"} size="sm" className="flex-1">{labels[t]}{t === "dine_in" && ` · Table ${tableNumber}`}</Button>)}
        </div>
        {!tableNumber && enabled.dine_in && <p className="text-xs text-muted">Eating with us? Scan the QR code on your table to order to your seat.</p>}
        <Field label={<>Your name{type === "dine_in" && " (optional)"}</>}><Input name="customerName" defaultValue={account?.name} autoComplete="name" required={type !== "dine_in"} maxLength={80} /></Field>
        {type !== "dine_in" && <Field label="Phone"><Input name="customerPhone" type="tel" defaultValue={account?.phone} autoComplete="tel" required maxLength={30} /></Field>}
        {type === "delivery" && <Field label="Delivery address"><TextArea name="deliveryAddress"  rows={2} required maxLength={300} /></Field>}
        <Field label="Anything we should know?"><TextArea name="notes"  rows={2} maxLength={300} /></Field>
        <div className="flex gap-2">
          <Input aria-label="Discount code" placeholder="Discount code" value={promo} onChange={(e) => { setPromo(e.target.value.toUpperCase()); setPromoProblem(""); }}  maxLength={30} />
          <Button type="button" variant="ghost" onClick={() => { setProblem(""); setPromoProblem(""); setApplied(promo); }}>Apply</Button>
        </div>
        {promoProblem && <p role="alert" className="text-sm font-semibold text-accent">{promoProblem}</p>}
        {points && (
          <div className="rounded-card border border-line p-3 text-sm">
            {points.usable > 0
              ? <label className="flex cursor-pointer items-center gap-2"><Checkbox checked={usePoints} onCheckedChange={(on) => setUsePoints(on === true)} />Use {points.usable} points for {formatMoney(points.worth, currency)} off</label>
              : <p>You have <b>{points.balance}</b> points{points.balance < points.minimum && `. Spend them from ${points.minimum}.`}</p>}
            <GuideButton id="points" className="mt-1 block text-xs text-muted underline">How points work</GuideButton>
            {points.earns > 0 && <p className="mt-1 text-xs text-muted">This order earns {points.earns} points once it’s completed.</p>}
          </div>
        )}
        <dl className="space-y-1 border-t border-line pt-3 text-sm">
          {totals ? <>
            {row("Subtotal", totals.subtotal, true)}{row(totals.discountLabel ?? "Discount", -totals.discount)}{row("Service charge", totals.serviceCharge)}
            {row("Delivery", totals.deliveryFee)}{row("Tax", totals.tax)}
            <div className="flex justify-between pt-2 text-lg font-bold"><dt>Total</dt><dd>{formatMoney(totals.total, currency)}</dd></div>
          </> : !problem && <div aria-label="Calculating" className="space-y-2"><div className="skeleton h-4" /><div className="skeleton h-4 w-2/3" /><div className="skeleton h-6" /></div>}
        </dl>
        {problem && <p role="alert" className="text-sm font-semibold text-accent">{problem}</p>}
        <fieldset>
          <legend className="label">How would you like to pay?</legend>
          <RadioGroup aria-label="Payment method" className="grid gap-2" value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}>
            {([
              ["cash", "Cash", type === "dine_in" ? "Pay at your table" : "Pay when you get your order"],
              ["card", type === "dine_in" ? "Card at the table" : "Card on collection", type === "dine_in" ? "We bring the card machine to you" : "Tap or insert your card"],
              ...(online ? [["online", "Pay online now", "Secure card payment page"]] : []),
            ] as [PaymentMethod, string, string][]).map(([value, label, hint]) => (
              <label key={value} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-card border border-line px-3 py-2 text-sm transition-colors has-data-[state=checked]:border-accent has-data-[state=checked]:bg-accent/10">
                <Radio value={value} />
                <span><b className="block">{label}</b><span className="text-xs text-muted">{hint}</span></span>
              </label>
            ))}
          </RadioGroup>
        </fieldset>
        <Button variant="primary" className="w-full" disabled={!totals || !types.length} busy={sending}>{sending ? "Sending…" : method === "online" ? "Place order and pay" : "Place order"}</Button>
      </form>
    </div>
  );
}
