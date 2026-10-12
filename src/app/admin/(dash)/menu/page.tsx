"use client";
import { useState } from "react";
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
          <button className="btn btn-ghost" onClick={() => { const name = prompt("New category name")?.trim(); if (name) void run("/api/admin/categories", "POST", { name }); }}>Add category</button>
          <button className="btn btn-primary" disabled={!data.categories.length} onClick={() => setEditing("new")}>Add item</button>
        </div>
      )}>Menu</Title>
      {data.categories.map((c) => (
        <section key={c.id} className="mb-6">
          <h2 className="mb-2 font-semibold">{c.name}</h2>
          <ul className="card divide-y divide-line">
            {data.items.filter((i) => i.categoryId === c.id).map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-3 p-3">
                <DishImage item={item} className="h-12 w-12" />
