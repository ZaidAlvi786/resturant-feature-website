"use client";
/** Everything this guest has ordered at the table, paid in one go: online, or cash or card to a member of staff. */
import Link from "next/link";
import { useEffect, useState } from "react";
import { BillSplit } from "@/components/site/BillSplit";
import { Button } from "@/components/ui/Button";
import { api, useApi } from "@/lib/client";
import { formatMoney } from "@/lib/money";
import type { Bill } from "@/modules/bill";

export function BillView({ tableNumber }: { tableNumber: number | null }) {
  const { data: bill, error, reload } = useApi<Bill>("/api/bill");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");

  // Coming back from the payment page: confirm with the provider, then show what is still owed.
  useEffect(() => { api("/api/bill", "POST", { action: "check" }).then(reload).catch(() => {}); }, [reload]);
  // Staff may mark it paid at any moment.
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) void reload(); }, 15_000); return () => clearInterval(t); }, [reload]);

  async function act(name: string, run: () => Promise<string>) {
    setBusy(name);
    setMessage("");
    try { setMessage(await run()); } catch (e) { setMessage((e as Error).message); }
    setBusy("");
  }
  const online = () => act("online", async () => {
    const { url } = await api<{ url: string | null }>("/api/bill", "POST", { action: "start" });
    if (url) location.assign(url);
    else await reload();
    return "";
  });
  const inPerson = (how: "cash" | "card") => act(how, async () => {
    await api("/api/table-requests", "POST", { kind: "bill", note: how === "cash" ? "Paying by cash" : "Paying by card" });
    return how === "cash" ? "A member of staff is coming to collect your cash." : "A member of staff is bringing the card machine.";
  });

  if (error) return <p role="alert" className="mx-auto max-w-md px-4 py-12 text-center text-muted">{error.message}</p>;
  if (!bill) return <div className="mx-auto max-w-md px-4 py-12"><div className="skeleton h-40 rounded-card" /></div>;
  const money = (n: number) => formatMoney(n, bill.currency);

  return (
    <div className="mx-auto max-w-md px-4 py-8">
      {tableNumber && <p className="eyebrow">Table {tableNumber}</p>}
      <h1 className="h-display text-4xl">Your bill</h1>
      {!bill.orders.length ? (
        <p className="card mt-6 p-6 text-center text-sm text-muted">Nothing on your bill yet. <Link href="/menu" className="underline">See the menu</Link></p>
      ) : (
        <>
          <ul className="card mt-6 divide-y divide-line text-sm">
            {bill.orders.map((o) => (
              <li key={o.token} className="flex justify-between gap-3 p-4">
                <span><Link href={`/order/${o.token}`} className="font-semibold underline-grow">Order #{o.number}</Link><span className="block text-muted">{o.items}</span></span>
                <span className="text-right font-semibold">{money(o.total)}{o.paid && <span className="block text-xs text-emerald-600">Paid</span>}</span>
              </li>
            ))}
            {bill.paid > 0 && <li className="flex justify-between p-4 text-muted"><span>Already paid</span><span>{money(bill.paid)}</span></li>}
            <li className="flex justify-between p-4 text-lg font-bold"><span>To pay</span><span>{money(bill.due)}</span></li>
          </ul>

          {bill.due === 0 ? <p role="status" className="card mt-4 p-5 text-center text-sm">All paid. Thank you! ★</p> : (
            <>
              <BillSplit total={bill.due} currency={bill.currency} />
              <div className="mt-4 space-y-2">
                {bill.online && <Button variant="primary" className="w-full" busy={busy === "online"} onClick={online}>Pay {money(bill.due)} by card now</Button>}
                {tableNumber && (
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="ghost" busy={busy === "cash"} onClick={() => inPerson("cash")}>Pay with cash</Button>
                    <Button variant="ghost" busy={busy === "card"} onClick={() => inPerson("card")}>Card machine</Button>
                  </div>
                )}
              </div>
            </>
          )}
          {message && <p role="status" className="mt-3 text-center text-sm text-accent">{message}</p>}
          <Link href="/menu" className="btn btn-ghost mt-4 w-full">Order something else</Link>
        </>
      )}
    </div>
  );
}
