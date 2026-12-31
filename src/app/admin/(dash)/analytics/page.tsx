"use client";
import { Button } from "@/components/ui/Button";
import { useState } from "react";
import { Empty, Loading, Title, useAdminData } from "@/components/admin/Shell";
import { formatMoney } from "@/lib/money";

interface Analytics {
  currency: string; revenue: number; orders: number; average: number;
  daily: { day: string; orders: number; revenue: number }[];
  dishes: { name: string; quantity: number; revenue: number }[];
  categories: { name: string; revenue: number }[];
}

function Bars({ rows, format }: { rows: { label: string; value: number; extra?: string }[]; format(v: number): string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <Empty>No sales in this period.</Empty>;
  return (
    <ul className="card space-y-2 p-4 text-xs">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[7rem_1fr_6rem] items-center gap-2">
          <span className="truncate">{r.label}</span>
          <span className="h-4"><span className="block h-full rounded-r bg-sky-700" style={{ width: `${(r.value / max) * 100}%` }} /></span>
          <span className="text-right">{format(r.value)}{r.extra}</span>
        </li>
      ))}
    </ul>
  );
}

export default function AnalyticsPage() {
  const [days, setDays] = useState(7);
  const { data } = useAdminData<Analytics>(`/api/admin/analytics?days=${days}`);
  const money = (v: number) => formatMoney(v, data?.currency ?? "USD");
  return (
    <>
      <Title actions={<div className="flex gap-1">{[[1, "Today"], [7, "7 days"], [30, "30 days"], [90, "90 days"]].map(([d, label]) => <Button key={d} onClick={() => setDays(d as number)} variant={days === d ? "primary" : "ghost"} size="sm">{label}</Button>)}</div>}>Analytics</Title>
      {!data ? <Loading /> : (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            {[["Revenue", money(data.revenue)], ["Accepted orders", data.orders], ["Average order", money(data.average)]].map(([k, v]) => <div key={k} className="card p-4"><p className="text-xs text-muted">{k}</p><p className="h-display text-3xl">{v}</p></div>)}
          </div>
          <section><h2 className="mb-2 font-semibold">Revenue by day</h2><Bars format={money} rows={data.daily.map((d) => ({ label: d.day, value: d.revenue, extra: ` · ${d.orders}` }))} /></section>
          <div className="grid gap-6 lg:grid-cols-2">
            <section><h2 className="mb-2 font-semibold">Best sellers (units)</h2><Bars format={String} rows={data.dishes.map((d) => ({ label: d.name, value: d.quantity }))} /></section>
            <section><h2 className="mb-2 font-semibold">Categories</h2><Bars format={money} rows={data.categories.map((c) => ({ label: c.name, value: c.revenue }))} /></section>
          </div>
        </div>
      )}
    </>
  );
}
