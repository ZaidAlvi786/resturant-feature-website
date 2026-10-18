"use client";
import Link from "next/link";
import { statusColor, where } from "@/components/admin/OrderCard";
import { Empty, Loading, Title, useAdmin, useAdminData } from "@/components/admin/Shell";
import { formatMoney } from "@/lib/money";
import { statusLabel } from "@/modules/order-state";
import type { OrderView } from "@/modules/orders";

interface Overview {
  today: { total: number; revenue: number; average: number; completed: number };
  open: { pending: number; confirmed: number; preparing: number; occupied: number; tables: number };
  popular: { name: string; quantity: number }[];
  recent: OrderView[];
}

export default function OverviewPage() {
  const { currency, role } = useAdmin();
  const { data } = useAdminData<Overview>("/api/admin/overview");
  if (role === "kitchen") return <Link href="/admin/kitchen" className="btn btn-primary">Open the kitchen display</Link>;
  if (!data) return <Loading />;
  const stats: [string, React.ReactNode][] = [
    ["Orders today", data.today.total], ["Revenue today", formatMoney(data.today.revenue, currency)],
    ["Average order", formatMoney(data.today.average, currency)], ["Completed today", data.today.completed],
    ["Pending now", data.open.pending], ["Confirmed now", data.open.confirmed], ["Preparing now", data.open.preparing],
    ["Tables occupied", `${data.open.occupied} / ${data.open.tables}`],
  ];
  return (
    <>
      <Title>Overview</Title>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map(([label, value]) => <div key={label} className="card p-4"><p className="text-xs text-muted">{label}</p><p className="h-display mt-1 text-3xl">{value}</p></div>)}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <section>
          <h2 className="mb-2 font-semibold">Recent orders</h2>
          {!data.recent.length ? <Empty>No orders yet. Scan a table QR code to place a test order.</Empty> : (
            <ul className="card divide-y divide-line text-sm">
              {data.recent.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center gap-3 p-3">
                  <b>#{o.number}</b><span className="text-muted">{where(o)}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${statusColor[o.status]}`}>{statusLabel(o.status, o.type)}</span>
                  <span className="ml-auto">{formatMoney(o.total, currency)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2 className="mb-2 font-semibold">Popular, last 30 days</h2>
          {!data.popular.length ? <Empty>No sales yet.</Empty> : (
            <ol className="card divide-y divide-line text-sm">{data.popular.map((p) => <li key={p.name} className="flex justify-between p-3"><span>{p.name}</span><b>{p.quantity}</b></li>)}</ol>
          )}
        </section>
      </div>
    </>
  );
}
