"use client";
import { Checkbox } from "@/components/ui/Choice";
import { Button } from "@/components/ui/Button";
import { useState } from "react";
import { ask } from "@/components/Dialog";
import { DishImage } from "@/components/art/DishArt";
import { ItemEditor } from "@/components/admin/ItemEditor";
import { Loading, Title, useAction, useAdmin, useAdminData } from "@/components/admin/Shell";
import { formatMoney } from "@/lib/money";
import type { Menu, MenuItem } from "@/modules/types";

export default function MenuAdminPage() {
  const { role, currency } = useAdmin();
  const manage = role === "owner" || role === "manager";
  const { data, reload } = useAdminData<Menu>("/api/admin/menu");
  const { run } = useAction(reload);
  const [editing, setEditing] = useState<MenuItem | "new" | null>(null);
  if (!data) return <Loading />;
  if (editing) return <ItemEditor item={editing === "new" ? null : editing} categories={data.categories} onDone={() => { setEditing(null); void reload(); }} />;

  return (
    <>
      <Title actions={manage && (
        <div className="flex gap-2">
          <Button variant="ghost" onClick={async () => { const name = await ask({ title: "New category", input: { label: "Category name", required: true, max: 40 }, confirm: "Add" }); if (name) void run("/api/admin/categories", "POST", { name }); }}>Add category</Button>
          <Button variant="primary" disabled={!data.categories.length} onClick={() => setEditing("new")}>Add item</Button>
        </div>
      )}>Menu</Title>
      {data.categories.map((c) => (
        <section key={c.id} className="mb-6">
          <h2 className="mb-2 font-semibold">{c.name}</h2>
          <ul className="card divide-y divide-line">
            {data.items.filter((i) => i.categoryId === c.id).map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-3 p-3">
                <DishImage item={item} className="h-12 w-12" />
                <div className="min-w-32 flex-1"><p className="text-sm font-semibold">{item.name}</p><p className="text-xs text-muted">{formatMoney(item.price, currency)}{item.discountPercent > 0 && ` · −${item.discountPercent}%`}</p></div>
                <label className="flex items-center gap-1 text-xs"><Checkbox checked={item.available} onCheckedChange={(on) => run(`/api/admin/menu/${item.id}`, "PATCH", { available: on === true })} />Available</label>
                {manage && <>
                  <label className="flex items-center gap-1 text-xs"><Checkbox checked={item.featured} onCheckedChange={(on) => run(`/api/admin/menu/${item.id}`, "PATCH", { featured: on === true })} />Featured</label>
                  <Button variant="ghost" size="sm" onClick={() => setEditing(item)}>Edit</Button>
                  <Button variant="ghost" size="sm" onClick={async () => { if (await ask({ title: `Archive ${item.name}?`, body: "It leaves the menu but stays in order history.", confirm: "Archive", danger: true }) !== null) void run(`/api/admin/menu/${item.id}`, "PATCH", { archived: true }); }}>Archive</Button>
                </>}
              </li>
            ))}
            {!data.items.some((i) => i.categoryId === c.id) && <li className="p-3 text-sm text-muted">No items.</li>}
          </ul>
        </section>
      ))}
    </>
  );
}
