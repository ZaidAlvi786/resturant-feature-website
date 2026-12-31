"use client";
import { useAction, useAdminData } from "@/components/admin/Shell";
import { Button } from "@/components/ui/Button";
import { formatMoney } from "@/lib/money";
import type { TableRequest } from "@/modules/extras";

/** Tables asking for someone, shown above every staff page until dealt with. */
export function TableRequests() {
  const { data, reload } = useAdminData<TableRequest[]>("/api/admin/requests");
  const { run, busy } = useAction(reload);
  if (!data?.length) return null;
  return (
    <ul aria-label="Table requests" className="no-print mb-6 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {data.map((r) => (
        <li key={r.id} className="card page-in flex items-center justify-between gap-3 border-accent p-3 text-sm">
          <span>
            <b>Table {r.tableNumber}</b> {r.kind === "bill" ? "wants the bill" : "is calling"}
            {r.kind === "bill" && <span className="block font-semibold">{r.due > 0 ? `${formatMoney(r.due, r.currency)} · ${r.orders} order${r.orders > 1 ? "s" : ""}` : "Nothing left to pay"}</span>}
            {r.note && <span className="block text-muted">{r.note}</span>}
          </span>
          <span className="flex flex-col gap-1">
            {r.due > 0 && (["cash", "card"] as const).map((paid) => (
              <Button key={paid} variant="primary" size="sm" disabled={busy} onClick={() => run("/api/admin/requests", "PATCH", { id: r.id, paid })}>Paid by {paid}</Button>
            ))}
            <Button variant={r.due > 0 ? "ghost" : "primary"} size="sm" disabled={busy} onClick={() => run("/api/admin/requests", "PATCH", { id: r.id })}>Done</Button>
          </span>
        </li>
      ))}
    </ul>
  );
}
