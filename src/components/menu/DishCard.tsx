"use client";
import Link from "next/link";
import { DishImage } from "@/components/art/DishArt";
import { formatMoney } from "@/lib/money";
import { basePrice } from "@/modules/pricing";
import type { MenuItem } from "@/modules/types";

export function DishCard({ item, currency, onSelect }: { item: MenuItem; currency: string; onSelect?: (item: MenuItem) => void }) {
  const inner = (
    <>
      <div className="-mx-3 -mt-3 overflow-hidden rounded-t-card">
        <DishImage item={item} className="aspect-4/3! w-full rounded-none!" />
      </div>
      <div className="mt-3 flex-1">
        <h3 className="font-display text-lg font-semibold leading-tight">{item.name}</h3>
        <p className="mt-1 line-clamp-2 text-xs text-muted">{item.description}</p>
        {item.diet.length > 0 && <p className="mt-1 text-[10px] uppercase tracking-wider text-muted">{item.diet.join(" · ")}</p>}
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">
          {(item.builder || item.variants.length > 1) && "from "}{formatMoney(basePrice(item) + Math.min(0, ...item.variants.map((v) => v.priceDelta)), currency)}
          {item.discountPercent > 0 && <span className="ml-2 text-xs text-accent">−{item.discountPercent}%</span>}
        </span>
        <span aria-hidden className="plus flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-lg text-accent-ink">{item.builder ? "→" : "+"}</span>
      </div>
      {!item.available && <span className="absolute left-3 top-3 rounded-full bg-ink px-2 py-1 text-[10px] font-semibold text-bg">Sold out</span>}
    </>
  );
  const cls = `card lift relative flex h-full w-full flex-col p-3 text-left${item.available ? "" : "opacity-55"}`;
  if (item.builder) return <Link href={`/build/${item.slug}`} className={cls}>{inner}</Link>;
  if (onSelect) return <button className={cls} onClick={() => onSelect(item)}>{inner}</button>;
  return <Link href={`/menu?item=${item.slug}`} className={cls}>{inner}</Link>;
}
