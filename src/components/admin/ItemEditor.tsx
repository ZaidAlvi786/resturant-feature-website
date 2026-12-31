"use client";
import { Select } from "@/components/ui/Select";
import { Checkbox, Radio, RadioGroup } from "@/components/ui/Choice";
import { Button } from "@/components/ui/Button";
import { Field, Input, TextArea } from "@/components/ui/Field";
import { useState } from "react";
import { DishArt } from "@/components/art/DishArt";
import { api } from "@/lib/client";
import type { Category, MenuItem } from "@/modules/types";
import { Title, useAction, useAdmin } from "./Shell";

const toMinor = (v: string) => Math.round(Number(v || 0) * 100);
const list = (v: string) => v.split(",").map((s) => s.trim()).filter(Boolean);
const artChoices = ["pizza|sauce:tomato|cheese:mozzarella", "ramen|noodle:ramen|broth:shoyu", "salad|top:tomato", "bread", "gyoza", "dessert", "drink|#e9c94a", "plate"];

/** Option lines are "Name, price, layer" so a whole group can be edited as text. */
const optionsToText = (options: MenuItem["groups"][number]["options"]) => options.map((o) => [o.name, (o.price / 100).toFixed(2), o.layer, o.available ? "" : "sold out"].filter((x, i) => i < 2 || x).join(", ")).join("\n");
const textToOptions = (text: string) => text.split("\n").filter((l) => l.trim()).map((line) => {
  const [name, price = "0", ...rest] = line.split(",").map((s) => s.trim());
  return { name, price: toMinor(price), layer: rest.find((r) => r.includes(":")) ?? null, available: !rest.includes("sold out") };
});

export function ItemEditor({ item, categories, onDone }: { item: MenuItem | null; categories: Category[]; onDone(): void }) {
  const { fail } = useAdmin();
  const { run, busy } = useAction();
  const [art, setArt] = useState(item?.art ?? "plate");
  const [images, setImages] = useState(item?.images ?? []);
  const [sizes, setSizes] = useState((item?.variants ?? []).map((v) => ({ name: v.name, price: (v.priceDelta / 100).toFixed(2), isDefault: v.isDefault })));
  const [groups, setGroups] = useState((item?.groups ?? []).map((g) => ({ name: g.name, min: g.min, max: g.max, text: optionsToText(g.options) })));

  async function upload(file?: File) {
    if (!file) return;
    const form = new FormData();
    form.set("file", file);
    try { const { url } = await api<{ url: string }>("/api/admin/upload", "POST", form); setImages((all) => [...all, url].slice(0, 6)); }
    catch (e) { fail(e); }
  }

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "");
    const on = (k: string) => f.get(k) === "on";
    const ok = await run(item ? `/api/admin/menu/${item.id}` : "/api/admin/menu", item ? "PUT" : "POST", {
      categoryId: text("categoryId"), name: text("name"), description: text("description"), price: toMinor(text("price")),
      discountPercent: Number(text("discount") || 0), art, images, ingredients: list(text("ingredients")), allergens: list(text("allergens")),
      diet: list(text("diet")), prepMinutes: Number(text("prep")) || null, available: on("available"), featured: on("featured"),
      popular: on("popular"), chefPick: on("chefPick"), builder: on("builder"),
      variants: sizes.map((s) => ({ name: s.name, priceDelta: toMinor(s.price), isDefault: s.isDefault })),
      groups: groups.map((g) => ({ name: g.name, min: g.min, max: g.max, options: textToOptions(g.text) })),
    });
    if (ok) onDone();
  }

  const input = (name: string, label: string, value: string | number, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field label={<>{label}</>}><Input name={name} defaultValue={value}  {...props} /></Field>
  );
  return (
    <form method="post" onSubmit={save} className="max-w-3xl space-y-5">
      <Title actions={<Button type="button" variant="ghost" onClick={onDone}>Cancel</Button>}>{item ? `Edit ${item.name}` : "New item"}</Title>
      <div className="card grid gap-4 p-4 sm:grid-cols-2">
        {input("name", "Name", item?.name ?? "", { required: true, maxLength: 80 })}
        <Field label="Category"><Select name="categoryId" defaultValue={item?.categoryId ?? categories[0]?.id} options={categories.map((c) => ({ value: c.id, label: c.name }))} /></Field>
        <Field label="Description" className="sm:col-span-2"><TextArea name="description" defaultValue={item?.description} rows={2} maxLength={400} /></Field>
        {input("price", "Price", item ? (item.price / 100).toFixed(2) : "", { type: "number", step: "0.01", min: 0, required: true })}
        {input("discount", "Discount %", item?.discountPercent ?? 0, { type: "number", min: 0, max: 90 })}
        {input("prep", "Preparation minutes", item?.prepMinutes ?? "", { type: "number", min: 1, max: 240 })}
        {input("diet", "Dietary labels (comma separated)", item?.diet.join(", ") ?? "")}
        {input("ingredients", "Ingredients (comma separated)", item?.ingredients.join(", ") ?? "")}
        {input("allergens", "Allergens (comma separated)", item?.allergens.join(", ") ?? "")}
        <div className="flex flex-wrap gap-4 text-sm sm:col-span-2">
          {([["available", "Available", item?.available ?? true], ["featured", "Featured", item?.featured], ["popular", "Popular", item?.popular], ["chefPick", "Chef pick", item?.chefPick], ["builder", "Live builder", item?.builder]] as const).map(([name, label, checked]) => (
            <label key={name} className="flex items-center gap-2"><Checkbox name={name} defaultChecked={!!checked} />{label}</label>
          ))}
        </div>
      </div>

      <div className="card space-y-3 p-4">
        <h2 className="font-semibold">Photos</h2>
        <div className="flex flex-wrap items-center gap-3">
          {images.map((url) => (
            // eslint-disable-next-line @next/next/no-img-element
            <button type="button" key={url} title="Remove photo" onClick={() => setImages(images.filter((u) => u !== url))}><img src={url} alt="Dish" className="h-20 w-20 rounded-card object-cover" /></button>
          ))}
          <input type="file" aria-label="Upload photo" accept="image/jpeg,image/png,image/webp" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} className="text-sm" />
        </div>
        <p className="text-xs text-muted">Click a photo to remove it. Without a photo, this illustration is used:</p>
        <div className="flex items-center gap-3">
          <DishArt art={art} className="h-20 w-20" />
          <Select aria-label="Illustration" className="!w-auto" value={art} onValueChange={setArt}
            options={[...(artChoices.includes(art) ? [] : [{ value: art, label: "Current" }]), ...artChoices.map((a) => ({ value: a, label: a.split("|")[0] }))]} />
        </div>
      </div>

      <div className="card space-y-2 p-4">
        <h2 className="font-semibold">Sizes</h2>
        <RadioGroup aria-label="Default size" className="space-y-2" value={String(sizes.findIndex((s) => s.isDefault))} onValueChange={(v) => setSizes(sizes.map((x, n) => ({ ...x, isDefault: n === Number(v) })))}>
        {sizes.map((s, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2">
            <Input aria-label="Size name" required className="max-w-48" value={s.name} onChange={(e) => setSizes(sizes.map((x, n) => (n === i ? { ...x, name: e.target.value } : x)))} />
            <Input aria-label="Price difference" type="number" step="0.01" className="max-w-32" value={s.price} onChange={(e) => setSizes(sizes.map((x, n) => (n === i ? { ...x, price: e.target.value } : x)))} />
            <label className="flex items-center gap-1 text-xs"><Radio value={String(i)} />Default</label>
            <Button type="button" variant="ghost" size="sm" onClick={() => setSizes(sizes.filter((_, n) => n !== i))}>Remove</Button>
          </div>
        ))}
        </RadioGroup>
        <Button type="button" variant="ghost" size="sm" onClick={() => setSizes([...sizes, { name: "", price: "0.00", isDefault: !sizes.length }])}>Add size</Button>
      </div>

      <div className="card space-y-4 p-4">
        <h2 className="font-semibold">Add-ons and options</h2>
        <p className="text-xs text-muted">One option per line: <code>Name, price</code>, optionally followed by an artwork layer (such as <code>top:basil</code>) or <code>sold out</code>.</p>
        {groups.map((g, i) => {
          const set = (patch: Partial<typeof g>) => setGroups(groups.map((x, n) => (n === i ? { ...x, ...patch } : x)));
          return (
            <div key={i} className="space-y-2 rounded-card border border-line p-3">
              <div className="flex flex-wrap gap-2">
                <Input aria-label="Group name" required placeholder="Group name" className="max-w-52" value={g.name} onChange={(e) => set({ name: e.target.value })} />
                <label className="flex items-center gap-1 text-xs">Min<Input type="number" min={0} max={20} className="w-16" value={g.min} onChange={(e) => set({ min: Number(e.target.value) })} /></label>
                <label className="flex items-center gap-1 text-xs">Max<Input type="number" min={1} max={20} className="w-16" value={g.max} onChange={(e) => set({ max: Number(e.target.value) })} /></label>
                <Button type="button" variant="ghost" size="sm" onClick={() => setGroups(groups.filter((_, n) => n !== i))}>Remove group</Button>
              </div>
              <TextArea aria-label="Options" required rows={4} className="font-mono" value={g.text} onChange={(e) => set({ text: e.target.value })} />
            </div>
          );
        })}
        <Button type="button" variant="ghost" size="sm" onClick={() => setGroups([...groups, { name: "", min: 0, max: 3, text: "" }])}>Add group</Button>
      </div>
      <Button variant="primary" disabled={busy}>{busy ? "Saving…" : "Save item"}</Button>
    </form>
  );
}
