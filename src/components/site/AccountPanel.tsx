"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ReorderButton } from "@/components/site/ReorderButton";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { api } from "@/lib/client";
import { formatMoney } from "@/lib/money";
import { statusLabel } from "@/modules/order-state";
import type { Customer, Loyalty } from "@/modules/customers";
import { GuideButton } from "@/components/site/Guide";
import type { PastOrder } from "@/modules/extras";
import type { OrderStatus } from "@/modules/types";

interface Points { balance: number; perUnit: number; minimum: number; worth: number; currency: string }

export function AccountPanel({ customer, orders, loyalty, points, timeZone }: { customer: Customer; orders: PastOrder[]; loyalty: Loyalty | null; points: Points | null; timeZone: string }) {
  // Fixed locale and the restaurant’s time zone, so server and browser print the same date.
  const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone });
  const router = useRouter();
  const [saved, setSaved] = useState("");

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      await api("/api/account/profile", "POST", Object.fromEntries(new FormData(e.currentTarget)));
      setSaved("Saved.");
      router.refresh();
    } catch (err) { setSaved((err as Error).message); }
  }
  const [sent, setSent] = useState("");
  async function sendAgain() {
    try { await api("/api/account/confirm/send", "POST"); setSent("Sent. Check your inbox and spam folder."); }
    catch (err) { setSent((err as Error).message); }
  }
  async function signOut() {
    await api("/api/account/logout", "POST").catch(() => {});
    location.assign("/account");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="eyebrow">Your account</p><h1 className="h-display text-4xl">Hi, {customer.name.split(" ")[0]}</h1><p className="text-sm text-muted">{customer.email}</p></div>
        <Button variant="ghost" size="sm" onClick={signOut}>Sign out</Button>
      </div>

      {!customer.verified && (
        <section className="card flex flex-wrap items-center justify-between gap-3 border-accent p-4 text-sm">
          <span><b>Please confirm your email</b><span role="status" className="block text-muted">{sent || `Open the link we email to ${customer.email}.`}</span></span>
          <Button variant="ghost" size="sm" onClick={sendAgain}>Send link</Button>
        </section>
      )}

      {points && (
        <section className="card p-5">
          <h2 className="h-display text-2xl">Reward points</h2>
          <p className="mt-2 text-4xl font-bold text-accent">{points.balance}</p>
          <p className="mt-1 text-sm text-muted">
            {points.balance >= points.minimum ? `Worth ${formatMoney(points.worth, points.currency)}. Tick “Use points” when you order.` : `Spend them once you reach ${points.minimum}.`}
            {" "}You earn {points.perUnit} for every {formatMoney(100, points.currency)} of food.
          </p>
          <GuideButton id="points" className="mt-2 text-xs text-muted underline">How points work</GuideButton>
        </section>
      )}

      {loyalty && (
        <section className="card p-5">
          <h2 className="h-display text-2xl">{loyalty.rewardReady ? "Your reward is ready" : "Loyalty stamps"}</h2>
          <div className="mt-3 flex flex-wrap gap-2" role="img" aria-label={`${loyalty.stamps} of ${loyalty.every} stamps`}>
            {Array.from({ length: loyalty.every }, (_, i) => (
              <span key={i} style={{ animationDelay: `${i * 60}ms` }} className={`stamp ${i < loyalty.stamps ? "stamp-on" : ""}`}>{i < loyalty.stamps ? "✓" : i + 1}</span>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted">
            {loyalty.rewardReady ? `${loyalty.percent}% comes off your next order automatically.` : `${loyalty.every - loyalty.stamps} more completed order${loyalty.every - loyalty.stamps > 1 ? "s" : ""} for ${loyalty.percent}% off.`}
          </p>
        </section>
      )}

      <section>
        <h2 className="h-display mb-3 text-2xl">Your orders</h2>
        {!orders.length ? <p className="card p-6 text-center text-sm text-muted">No orders yet. <Link href="/menu" className="underline">See the menu</Link></p> : (
          <ul className="stagger space-y-3">
            {orders.map((o) => (
              <li key={o.token} className="card flex flex-wrap items-start justify-between gap-3 p-4 text-sm">
                <div className="min-w-48 flex-1">
                  <p><b>#{o.number}</b> <span className="text-muted">· {day.format(new Date(o.createdAt))} · {statusLabel(o.status as OrderStatus, o.type)}</span></p>
                  <p className="mt-1 text-muted">{o.items}</p>
                  <p className="mt-1 font-semibold">{formatMoney(o.total, o.currency)}{o.pointsEarned > 0 && o.status !== "rejected" && o.status !== "cancelled" && <span className="ml-2 text-xs font-normal text-muted">{o.status === "completed" ? "+" : "earns "}{o.pointsEarned} points</span>}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <ReorderButton token={o.token} className="text-right" />
                  {(o.status === "served" || o.status === "completed") && !o.reviewed && <Link href={`/order/${o.token}#review`} className="text-xs font-semibold text-accent">★ Rate this order</Link>}
                  <Link href={`/order/${o.token}`} className="more text-xs text-muted">View <span aria-hidden>→</span></Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form method="post" onSubmit={save} className="card grid gap-3 p-5 sm:grid-cols-2">
        <h2 className="h-display text-2xl sm:col-span-2">Your details</h2>
        <Field label="Name"><Input name="name" required maxLength={80} defaultValue={customer.name} autoComplete="name" /></Field>
        <Field label="Phone"><Input name="phone" type="tel" maxLength={30} defaultValue={customer.phone ?? ""} autoComplete="tel" /></Field>
        <Button variant="primary" className="sm:col-span-2">Save</Button>
        {saved && <p role="status" className="text-sm text-muted sm:col-span-2">{saved}</p>}
      </form>
    </div>
  );
}
