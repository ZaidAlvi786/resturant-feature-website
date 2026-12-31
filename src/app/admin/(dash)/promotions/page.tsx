"use client";
import { Select } from "@/components/ui/Select";
import { Checkbox } from "@/components/ui/Choice";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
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
        <Field label="Code"><Input name="code" required minLength={3} maxLength={30} pattern="[A-Za-z0-9]+" className="uppercase" /></Field>
        <Field label="Headline" className="sm:col-span-2"><Input name="title" required maxLength={80} /></Field>
        <Field label="Type"><Select value={kind} onValueChange={setKind} options={[{ value: "percent", label: "Percentage off" }, { value: "fixed", label: "Amount off" }, { value: "bogo", label: "Buy one, get one" }]} /></Field>
        {kind === "bogo"
          ? <Field label="Item"><Select name="itemId" required options={menu?.items.map((i) => ({ value: i.id, label: i.name })) ?? []} /></Field>
          : <Field label={<>{kind === "percent" ? "Percent" : "Amount"}</>}><Input name="value" type="number" required min={0.01} max={kind === "percent" ? 100 : undefined} step={kind === "percent" ? 1 : 0.01} /></Field>}
        <Field label="Minimum order"><Input name="min" type="number" min={0} step="0.01" /></Field>
        <Field label="Last day (optional)"><Input name="endsAt" type="date" /></Field>
        <label className="flex items-center gap-2 text-sm"><Checkbox name="banner" />Show banner on website</label>
        <Button variant="primary" disabled={busy}>Create promotion</Button>
      </form>
      {!data ? <Loading /> : !data.length ? <Empty>No promotions.</Empty> : (
        <ul className="card divide-y divide-line">
          {data.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
              <b className="tracking-widest">{p.code}</b><span>{p.title}</span>
              <span className="text-muted">{p.kind === "percent" ? `${p.value}%` : p.kind === "fixed" ? formatMoney(p.value, currency) : "BOGO"} · used {p.usedCount}×</span>
              <label className="ml-auto flex items-center gap-2"><Checkbox checked={p.active} onCheckedChange={(on) => run("/api/admin/promotions", "PATCH", { id: p.id, active: on === true })} />Active</label>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
