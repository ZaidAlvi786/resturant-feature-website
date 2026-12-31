"use client";
import { Button } from "@/components/ui/Button";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { where } from "@/components/admin/OrderCard";
import { Loading, Title, useAction, useAdmin, useAdminData } from "@/components/admin/Shell";
import { allowedNext } from "@/modules/order-state";
import type { OrderView } from "@/modules/orders";
import type { OrderStatus } from "@/modules/types";

const columns: { title: string; statuses: OrderStatus[]; tone: string }[] = [
  { title: "Incoming", statuses: ["pending"], tone: "border-amber-500" },
  { title: "To cook", statuses: ["confirmed"], tone: "border-sky-500" },
  { title: "Cooking", statuses: ["preparing"], tone: "border-violet-500" },
  { title: "Ready", statuses: ["ready"], tone: "border-emerald-500" },
];
const actions: Partial<Record<OrderStatus, [OrderStatus, string]>> = {
  pending: ["confirmed", "Accept"], confirmed: ["preparing", "Start cooking"], preparing: ["ready", "Food ready"], ready: ["served", "Hand off"],
};

export default function KitchenPage() {
  const { role } = useAdmin();
  const { data, reload } = useAdminData<OrderView[]>("/api/admin/orders?open=1");
  const { run, busy } = useAction(reload);
  const [now, setNow] = useState(0);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 15_000); return () => clearInterval(t); }, []);
  if (!data) return <Loading />;
  const queue = [...data].reverse();

  return (
    <>
      <Title actions={<Button variant="ghost" size="sm" onClick={() => document.documentElement.requestFullscreen()}>Full screen</Button>}>Kitchen</Title>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {columns.map((col) => {
          const tickets = queue.filter((o) => col.statuses.includes(o.status));
          return (
            <section key={col.title} aria-label={col.title}>
              <h2 className={`mb-3 flex justify-between border-b-4 pb-1 text-lg font-bold ${col.tone}`}>{col.title}<span>{tickets.length}</span></h2>
              <div className="space-y-3">
                <AnimatePresence mode="popLayout">
                  {tickets.map((o) => {
                    const action = actions[o.status];
                    const minutes = now ? Math.max(0, Math.floor((now - new Date(o.createdAt).getTime()) / 60_000)) : 0;
                    return (
                      <motion.article layout key={o.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className={`card border-l-8 p-4 ${col.tone}`}>
                        <header className="flex justify-between"><b className="text-2xl">#{o.number}</b><span className="text-sm font-semibold">{minutes} min</span></header>
                        <p className="text-lg font-semibold">{where(o)}</p>
                        <ul className="my-3 space-y-2 border-y border-line py-3">
                          {o.items.map((i, n) => (
                            <li key={n}>
                              <p className="text-lg font-bold">{i.quantity} × {i.name}</p>
                              <p className="text-sm text-muted">{[i.variantName, ...i.modifiers].filter(Boolean).join(", ")}</p>
                              {i.notes && <p className="rounded bg-amber-100 px-2 text-sm font-semibold text-amber-900">{i.notes}</p>}
                            </li>
                          ))}
                        </ul>
                        {o.notes && <p className="mb-2 rounded bg-amber-100 px-2 py-1 text-sm font-semibold text-amber-900">{o.notes}</p>}
                        {action && allowedNext(o.status, role).includes(action[0]) && (
                          <Button disabled={busy} variant="primary" className="w-full !min-h-14 text-base" onClick={() => run(`/api/admin/orders/${o.id}`, "PATCH", { status: action[0] })}>{action[1]}</Button>
                        )}
                        {action && !allowedNext(o.status, role).includes(action[0]) && <p className="text-center text-sm text-muted">Waiting for front of house</p>}
                      </motion.article>
                    );
                  })}
                </AnimatePresence>
                {!tickets.length && <p className="py-6 text-center text-sm text-muted">Clear</p>}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
