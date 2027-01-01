"use client";
import { Select } from "@/components/ui/Select";
import { Checkbox } from "@/components/ui/Choice";
import { Button } from "@/components/ui/Button";
import { Field, Input, TextArea } from "@/components/ui/Field";
import { useState } from "react";
import { HoursEditor } from "@/components/admin/HoursEditor";
import { Loading, Title, useAction, useAdmin, useAdminData } from "@/components/admin/Shell";
import { api } from "@/lib/client";
import type { Settings } from "@/modules/types";

const colors = ["bg", "surface", "ink", "muted", "line", "accent", "accentInk"] as const;

export default function SettingsPage() {
  const { data } = useAdminData<Settings>("/api/admin/settings");
  if (!data) return <Loading />;
  return <SettingsForm initial={data} />;
}

/** Edits a local copy, so a live event elsewhere can't overwrite half-typed changes. */
function SettingsForm({ initial }: { initial: Settings }) {
  const { fail } = useAdmin();
  const { run, busy } = useAction();
  const [s, setS] = useState(initial);
  const [closed, setClosed] = useState(initial.closedDates.join("\n"));
  const [socials, setSocials] = useState(Object.entries(initial.socials).map(([k, v]) => `${k} | ${v}`).join("\n"));
  const [saved, setSaved] = useState(false);
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => { setSaved(false); setS((old) => ({ ...old, [key]: value })); };
  const pairs = (text: string) => text.split("\n").filter((l) => l.includes("|")).map((l) => { const [a, ...b] = l.split("|"); return [a.trim(), b.join("|").trim()]; });

  async function upload(key: "logoUrl" | "coverUrl", file?: File) {
    if (!file) return;
    const form = new FormData();
    form.set("file", file);
    try { set(key, (await api<{ url: string }>("/api/admin/upload", "POST", form)).url); } catch (e) { fail(e); }
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaved(await run("/api/admin/settings", "PUT", { ...s, closedDates: closed.split(/[\s,]+/).filter(Boolean), socials: Object.fromEntries(pairs(socials)) }));
  }

  const text = (key: "name" | "tagline" | "address" | "phone" | "email" | "currency" | "timezone", label: string) => (
    <Field label={<>{label}</>}><Input value={s[key]} onChange={(e) => set(key, e.target.value)} /></Field>
  );
  const number = (key: "taxBps" | "serviceBps" | "deliveryFee" | "pointsWorth", label: string) => (
    <Field label={<>{label}</>}><Input type="number" min={0} step="0.01"  defaultValue={s[key] / 100} onChange={(e) => set(key, Math.round(Number(e.target.value) * 100))} /></Field>
  );
  const whole = (key: "lastOrderMinutes" | "diningMinutes" | "maxParty" | "mealDealPercent" | "loyaltyEvery" | "loyaltyPercent" | "pointsPerUnit" | "pointsMin", label: string) => (
    <Field label={<>{label}</>}><Input type="number" min={0} required  value={s[key]} onChange={(e) => set(key, Number(e.target.value))} /></Field>
  );
  const area = (label: string, value: string, onChange: (v: string) => void) => (
    <Field label={<>{label}</>} className="sm:col-span-2"><TextArea rows={3}  value={value} onChange={(e) => onChange(e.target.value)} /></Field>
  );
  const card = "card grid gap-4 p-4 sm:grid-cols-2";

  return (
    <form method="post" onSubmit={save} className="max-w-3xl space-y-5">
      <Title>Settings</Title>
      <section className={card}>
        <h2 className="font-semibold sm:col-span-2">Restaurant</h2>
        {text("name", "Name")}{text("tagline", "Tagline")}
        {area("Story", s.story, (v) => set("story", v))}
        {area("Chef’s note", s.chefNote, (v) => set("chefNote", v))}
        {text("address", "Address")}{text("phone", "Phone")}{text("email", "Email")}
        {area("Social links, one per line: name | https://…", socials, setSocials)}
      </section>
      <section className={card}>
        <h2 className="font-semibold sm:col-span-2">Opening hours</h2>
        <HoursEditor value={s.schedule} onChange={(v) => set("schedule", v)} />
        {area("Closed dates (holidays), one per line as YYYY-MM-DD", closed, (v) => { setSaved(false); setClosed(v); })}
        {whole("lastOrderMinutes", "Stop orders this many minutes before closing")}
      </section>
      <section className={card}>
        <h2 className="font-semibold sm:col-span-2">Reservations</h2>
        <Field label="Time between bookable slots"><Select value={String(s.slotMinutes)} onValueChange={(v) => set("slotMinutes", Number(v))} options={[15, 30, 60].map((m) => ({ value: String(m), label: `${m} minutes` }))} /></Field>
        {whole("diningMinutes", "How long a table is held (minutes)")}
        {whole("maxParty", "Largest party bookable online")}
        <Field label="Seats bookable at once (empty = all table seats)"><Input type="number" min={1}  value={s.seatCapacity ?? ""} onChange={(e) => set("seatCapacity", e.target.value ? Number(e.target.value) : null)} /></Field>
      </section>
      <section className={card}>
        <h2 className="font-semibold sm:col-span-2">Money and ordering</h2>
        {text("currency", "Currency (ISO code)")}{text("timezone", "Time zone (e.g. Europe/London)")}
        {number("taxBps", "Tax %")}{number("serviceBps", "Dine-in service charge %")}{number("deliveryFee", "Delivery fee")}
        {whole("mealDealPercent", "Meal deal: % off a main, side and drink (0 = off)")}
        {whole("loyaltyEvery", "Loyalty reward after this many orders (0 = off)")}
        {whole("loyaltyPercent", "Loyalty reward: % off")}
        {whole("pointsPerUnit", "Reward points earned for every 1 spent (0 = off)")}
        {number("pointsWorth", "Money off for 100 points")}
        {whole("pointsMin", "Fewest points a customer can spend")}
        <div className="flex flex-wrap gap-4 text-sm sm:col-span-2">
          {([["dineInEnabled", "Dine-in"], ["takeawayEnabled", "Takeaway"], ["deliveryEnabled", "Delivery"], ["reservationsEnabled", "Reservations"], ["orderingPaused", "Pause all ordering"]] as const).map(([k, label]) => (
            <label key={k} className="flex items-center gap-2"><Checkbox checked={s[k]} onCheckedChange={(on) => set(k, on === true)} />{label}</label>
          ))}
        </div>
      </section>
      <section className={card}>
        <h2 className="font-semibold sm:col-span-2">Branding</h2>
        {([["logoUrl", "Logo"], ["coverUrl", "Cover image"]] as const).map(([k, label]) => (
          <div key={k}>
            <span className="label">{label}</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {s[k] && <div className="mb-2 flex items-center gap-2"><img src={s[k]!} alt={label} className="h-16 w-16 rounded-card object-cover" /><Button type="button" variant="ghost" size="sm" onClick={() => set(k, null)}>Remove</Button></div>}
            <input type="file" aria-label={label} accept="image/jpeg,image/png,image/webp" className="text-sm" onChange={(e) => upload(k, e.target.files?.[0])} />
          </div>
        ))}
        <Field label="Heading font"><Select value={s.theme.display} onValueChange={(display) => set("theme", { ...s.theme, display })} options={[{ value: "fraunces", label: "Fraunces (serif)" }, { value: "bricolage", label: "Bricolage (grotesque)" }, { value: "inter", label: "Inter (clean)" }]} /></Field>
        <Field label="Corners"><Select value={s.theme.radius} onValueChange={(radius) => set("theme", { ...s.theme, radius })} options={[{ value: "2px", label: "Sharp" }, { value: "10px", label: "Soft" }, { value: "20px", label: "Round" }]} /></Field>
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          {colors.map((c) => <label key={c} className="text-center text-xs text-muted"><input type="color" className="block h-10 w-14" value={s.theme[c]} onChange={(e) => set("theme", { ...s.theme, [c]: e.target.value })} />{c}</label>)}
        </div>
      </section>
      <div className="flex items-center gap-3"><Button variant="primary" disabled={busy}>Save settings</Button>{saved && <span role="status" className="text-sm text-green-700">Saved</span>}</div>
    </form>
  );
}
