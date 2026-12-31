"use client";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { useState } from "react";
import { OrderCard } from "@/components/admin/OrderCard";
import { Empty, Loading, Title, useAdminData } from "@/components/admin/Shell";
import { statusLabel } from "@/modules/order-state";
import type { OrderView } from "@/modules/orders";

export default function OrdersPage() {
  const [filter, setFilter] = useState({ type: "", status: "", from: "", to: "" });
  const { data, reload } = useAdminData<OrderView[]>(`/api/admin/orders?${new URLSearchParams(filter)}`);
  const set = (patch: Partial<typeof filter>) => setFilter({ ...filter, ...patch });
  return (
    <>
      <Title>Orders</Title>
      <div className="mb-4 flex flex-wrap gap-2">
        {[["", "All orders"], ["dine_in", "Dine-in"], ["takeaway", "Takeaway"], ["delivery", "Delivery"]].map(([v, label]) => (
          <Button key={v} aria-pressed={filter.type === v} onClick={() => set({ type: v })} variant={filter.type === v ? "primary" : "ghost"} size="sm">{label}</Button>
        ))}
        <Select aria-label="Status" className="!min-h-9 !w-auto" value={filter.status} onValueChange={(status) => set({ status })}
          options={[{ value: "", label: "Any status" }, ...(["pending", "confirmed", "preparing", "ready", "served", "completed", "rejected", "cancelled"] as const).map((s) => ({ value: s, label: statusLabel(s, "dine_in") }))]} />
        <label className="flex items-center gap-1 text-xs text-muted">From<Input type="date" className="!min-h-9" value={filter.from} onChange={(e) => set({ from: e.target.value })} /></label>
        <label className="flex items-center gap-1 text-xs text-muted">To<Input type="date" className="!min-h-9" value={filter.to} onChange={(e) => set({ to: e.target.value })} /></label>
      </div>
      {!data ? <Loading /> : !data.length ? <Empty>No orders match these filters.</Empty> : (
        <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">{data.map((o) => <OrderCard key={o.id} order={o} onChange={reload} />)}</div>
      )}
    </>
  );
}
