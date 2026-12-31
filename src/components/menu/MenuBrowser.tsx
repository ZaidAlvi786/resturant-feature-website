"use client";
import { Select } from "@/components/ui/Select";
import { Input } from "@/components/ui/Field";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useMemo, useState } from "react";
import { DishImage } from "@/components/art/DishArt";
import type { Menu, MenuItem } from "@/modules/types";
import { DishCard } from "./DishCard";
import { ItemSheet } from "./ItemSheet";

export function MenuBrowser({ menu, currency, initialItem, initialCategory }: { menu: Menu; currency: string; initialItem?: string; initialCategory?: string }) {
  const [category, setCategory] = useState(initialCategory ?? "all");
  const [query, setQuery] = useState("");
  const [diet, setDiet] = useState("");
  const [open, setOpen] = useState<MenuItem | null>(() => menu.items.find((i) => i.slug === initialItem && !i.builder) ?? null);
  const close = useCallback(() => setOpen(null), []);
  const diets = useMemo(() => [...new Set(menu.items.flatMap((i) => i.diet))], [menu]);
  const q = query.trim().toLowerCase();
  /** Keeps each category together, in the same order as the chips, when everything is shown. */
  const rank = (id: string | null) => menu.categories.findIndex((c) => c.id === id);
  const items = menu.items.filter((i) =>
    (category === "all" || i.categoryId === category) &&
    (!diet || i.diet.includes(diet)) &&
    (!q || `${i.name} ${i.description} ${i.ingredients.join(" ")}`.toLowerCase().includes(q)))
    .sort((x, y) => rank(x.categoryId) - rank(y.categoryId));

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Input type="search" aria-label="Search the menu" placeholder="Search dishes or ingredients" value={query} onChange={(e) => setQuery(e.target.value)} className="max-w-sm flex-1" />
        {diets.length > 0 && (
          <Select aria-label="Dietary filter" className="!w-auto min-w-36" value={diet} onValueChange={setDiet} options={[{ value: "", label: "All diets" }, ...diets.map((d) => ({ value: d, label: <span className="capitalize">{d}</span> }))]} />
        )}
      </div>
      <nav aria-label="Categories" className="no-scrollbar sticky top-16 z-20 -mx-4 mt-3 flex gap-2 overflow-x-auto bg-bg/95 px-4 py-3">
        {[{ id: "all", name: "Everything" }, ...menu.categories].map((c) => {
          const sample = menu.items.find((i) => i.categoryId === c.id && !i.builder);
          const on = category === c.id;
          return (
            <button key={c.id} aria-pressed={on} onClick={() => setCategory(c.id)} className={`relative flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-line px-4 text-sm font-semibold ${on ? "text-accent-ink" : "bg-surface"}`}>
              {on && <motion.span layoutId="chip" className="absolute inset-0 rounded-full bg-accent" />}
              {sample && <DishImage item={{ ...sample, name: "" }} sizes="32px" className="relative -ml-2 h-8 w-8 rounded-full!" />}
              <span className="relative">{c.name}</span>
            </button>
          );
        })}
      </nav>
      <motion.div layout className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {items.map((item) => (
            <motion.div layout key={item.id} initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }}>
              <DishCard item={item} currency={currency} onSelect={setOpen} />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
      {!items.length && <p className="py-20 text-center text-muted">No dishes match. Try a different search or category.</p>}
      <AnimatePresence>{open && <ItemSheet key={open.id} item={open} currency={currency} onClose={close} />}</AnimatePresence>
    </>
  );
}
