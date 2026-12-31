"use client";
/** The table chip in the header: call a waiter, or ask for the bill and say how it should be split. */
import { useEffect, useState } from "react";
import { ask } from "@/components/Dialog";
import { api } from "@/lib/client";

export function CallStaff({ tableNumber }: { tableNumber: number }) {
  const [message, setMessage] = useState("");
  useEffect(() => { if (!message) return; const t = setTimeout(() => setMessage(""), 3500); return () => clearTimeout(t); }, [message]);

  async function call() {
    const kind = await ask({ title: `Table ${tableNumber}`, body: "What can we do for you?", choices: [{ value: "waiter", label: "Call a waiter" }, { value: "bill", label: "Ask for the bill" }] });
    if (!kind) return;
    let note: string | undefined;
    if (kind === "bill") {
      const ways = await ask({ title: "Split the bill?", body: "Leave it empty to pay it all together.", input: { label: "Split between how many people?", type: "number", max: 30 }, confirm: "Ask for the bill" });
      if (ways === null) return;
      if (Number(ways) > 1) note = `Split ${Math.round(Number(ways))} ways`;
    }
    try {
      await api("/api/table-requests", "POST", { kind, note });
      setMessage(kind === "bill" ? "The bill is on its way." : "A waiter is on the way.");
    } catch (e) { setMessage((e as Error).message); }
  }
  return (
    <>
      <button type="button" onClick={call} className="rounded-full border border-accent px-3 py-1 text-xs text-accent transition hover:bg-accent hover:text-accent-ink">
        Table {tableNumber} <span aria-hidden>🔔</span><span className="sr-only">: call staff</span>
      </button>
      {message && <span role="status" className="page-in fixed left-1/2 top-20 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-4 py-2 text-sm text-bg shadow-lg">{message}</span>}
    </>
  );
}
