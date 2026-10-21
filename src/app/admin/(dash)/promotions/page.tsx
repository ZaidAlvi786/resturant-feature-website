"use client";
import { useState } from "react";
import { Empty, Loading, Title, useAction, useAdmin, useAdminData } from "@/components/admin/Shell";
import { formatMoney } from "@/lib/money";
import type { PromoRow } from "@/modules/business";
import type { Menu } from "@/modules/types";

export default function PromotionsPage() {
  const { currency } = useAdmin();
  const { data, reload } = useAdminData<PromoRow[]>("/api/admin/promotions");
  const { data: menu } = useAdminData<Menu>("/api/admin/menu");
  const { run, busy } = useAction(reload);
  const [kind, setKind] = useState("percent");

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const ok = await run("/api/admin/promotions", "POST", {
      code: f.code, title: f.title, kind, value: kind === "percent" ? Number(f.value) : kind === "fixed" ? Math.round(Number(f.value) * 100) : 0,
      itemId: kind === "bogo" ? f.itemId : null, minSubtotal: Math.round(Number(f.min || 0) * 100), endsAt: f.endsAt || null, banner: f.banner === "on",
    });
    if (ok) form.reset();
  }

  return (
    <>
      <Title>Promotions</Title>
      <form method="post" onSubmit={add} className="card mb-6 grid gap-3 p-4 sm:grid-cols-3">
        <label><span className="label">Code</span><input name="code" required minLength={3} maxLength={30} pattern="[A-Za-z0-9]+" className="field uppercase" /></label>
        <label className="sm:col-span-2"><span className="label">Headline</span><input name="title" required maxLength={80} className="field" /></label>
        <label><span className="label">Type</span><select className="field" value={kind} onChange={(e) => setKind(e.target.value)}><option value="percent">Percentage off</option><option value="fixed">Amount off</option><option value="bogo">Buy one, get one</option></select></label>
        {kind === "bogo"
          ? <label><span className="label">Item</span><select name="itemId" required className="field">{menu?.items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label>
          : <label><span className="label">{kind === "percent" ? "Percent" : "Amount"}</span><input name="value" type="number" required min={0.01} max={kind === "percent" ? 100 : undefined} step={kind === "percent" ? 1 : 0.01} className="field" /></label>}
        <label><span className="label">Minimum order</span><input name="min" type="number" min={0} step="0.01" className="field" /></label>
        <label><span className="label">Last day (optional)</span><input name="endsAt" type="date" className="field" /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="banner" />Show banner on website</label>
        <button className="btn btn-primary" disabled={busy}>Create promotion</button>
      </form>
      {!data ? <Loading /> : !data.length ? <Empty>No promotions.</Empty> : (
        <ul className="card divide-y divide-line">
          {data.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
              <b className="tracking-widest">{p.code}</b><span>{p.title}</span>
              <span className="text-muted">{p.kind === "percent" ? `${p.value}%` : p.kind === "fixed" ? formatMoney(p.value, currency) : "BOGO"} · used {p.usedCount}×</span>
              <label className="ml-auto flex items-center gap-2"><input type="checkbox" checked={p.active} onChange={(e) => run("/api/admin/promotions", "PATCH", { id: p.id, active: e.target.checked })} />Active</label>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
